from datetime import datetime, timezone
from typing import Annotated, Optional
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status

from app.auth.jwt import get_user_id_from_supabase_access_token
from app.config import get_settings
from app.db import get_supabase
from app.models.tenant import TenantContext
from app.services.rbac import PermissionChecker, get_member_context


async def bearer_token(authorization: Annotated[Optional[str], Header()] = None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
        )
    return authorization[7:].strip()


async def current_user_id(token: Annotated[str, Depends(bearer_token)]) -> str:
    settings = get_settings()
    if settings.demo_token_matches(token):
        return settings.demo_user_id
    user_id = get_user_id_from_supabase_access_token(token)

    # Best-effort login activity touch. Never block request flow if audit table is missing.
    try:
        supabase = get_supabase()
        profile_res = (
            supabase.table("profiles")
            .select("email")
            .eq("id", user_id)
            .limit(1)
            .execute()
        )
        email = (profile_res.data or [{}])[0].get("email")
        existing = (
            supabase.table("login_users")
            .select("id, login_count")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if existing.data:
            row = existing.data[0]
            now_iso = datetime.now(timezone.utc).isoformat()
            supabase.table("login_users").update(
                {
                    "login_count": int(row.get("login_count") or 0) + 1,
                    "last_login_at": now_iso,
                    "last_seen_at": now_iso,
                }
            ).eq("id", row["id"]).execute()
        else:
            supabase.table("login_users").insert(
                {
                    "user_id": user_id,
                    "email": email,
                    "provider": "supabase",
                }
            ).execute()
    except Exception:
        pass

    return user_id


async def current_company_id(
    x_company_id: Annotated[Optional[str], Header(alias="X-Company-Id")] = None,
) -> Optional[UUID]:
    if not x_company_id:
        return None
    try:
        return UUID(x_company_id)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid company id") from e


async def tenant_context(
    token: Annotated[str, Depends(bearer_token)],
    user_id: Annotated[str, Depends(current_user_id)],
    company_id: Annotated[Optional[UUID], Depends(current_company_id)],
) -> TenantContext:
    settings = get_settings()
    resolved_company_id = company_id

    if settings.demo_token_matches(token):
        expected = UUID(settings.demo_company_id)
        if resolved_company_id is None:
            resolved_company_id = expected
        if resolved_company_id != expected:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Demo mode: select the demo company only",
            )
        return TenantContext(
            user_id=user_id,
            company_id=resolved_company_id,
            role_name="super_admin",
            permissions={"admin:all"},
        )

    supabase = get_supabase()
    if resolved_company_id is None:
        # Fallback: auto-pick first active membership when header is absent.
        member = (
            supabase.table("company_members")
            .select("company_id")
            .eq("user_id", user_id)
            .eq("is_active", True)
            .order("created_at", desc=False)
            .limit(1)
            .execute()
        )
        if not member.data:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "No active company membership found. Create/select a company first.",
            )
        resolved_company_id = UUID(str(member.data[0]["company_id"]))

    ctx = await get_member_context(supabase, user_id, resolved_company_id)
    if not ctx:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not a member of this company")
    return ctx


def require_permissions(*codes: str):
    async def _dep(ctx: Annotated[TenantContext, Depends(tenant_context)]) -> TenantContext:
        checker = PermissionChecker(ctx.permissions, ctx.role_name)
        checker.require(*codes)
        return ctx

    return _dep


async def platform_admin_context(
    user_id: Annotated[str, Depends(current_user_id)],
) -> TenantContext:
    """Super admin routes: first membership with super_admin role, or synthetic context."""
    supabase = get_supabase()
    res = (
        supabase.table("company_members")
        .select("company_id, roles(name)")
        .eq("user_id", user_id)
        .eq("is_active", True)
        .execute()
    )
    for row in res.data or []:
        role = row.get("roles") or {}
        if role.get("name") == "super_admin":
            cid = UUID(str(row["company_id"]))
            ctx = await get_member_context(supabase, user_id, cid)
            if ctx:
                return ctx
    raise HTTPException(status.HTTP_403_FORBIDDEN, "Super admin access required")
