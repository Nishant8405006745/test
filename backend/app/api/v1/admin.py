from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import ActivityLogOut, AssignRoleBody, Message, UserAdminOut
from app.services.rbac import log_activity

router = APIRouter()


@router.get("/roles")
async def list_roles(ctx: Annotated[TenantContext, Depends(require_permissions("users:read"))]):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return demo.DEMO_ROLES

    supabase = get_supabase()
    try:
        res = supabase.table("roles").select("id, name, description").order("name").execute()
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    return res.data or []


@router.get("/users", response_model=list[UserAdminOut])
async def list_users(
    ctx: Annotated[TenantContext, Depends(require_permissions("users:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return [
            UserAdminOut(
                user_id=UUID(u["user_id"]),
                email=u["email"],
                full_name=u["full_name"],
                role_id=UUID(u["role_id"]),
                role_name=u["role_name"],
                is_active=u["is_active"],
            )
            for u in demo.DEMO_USERS
        ]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("company_members")
            .select("user_id, role_id, is_active, roles(name)")
            .eq("company_id", str(ctx.company_id))
            .execute()
        )
        user_ids = [str(r["user_id"]) for r in (res.data or [])]
        profiles_map: dict[str, dict] = {}
        if user_ids:
            pr = supabase.table("profiles").select("id, email, full_name").in_("id", user_ids).execute()
            for p in pr.data or []:
                profiles_map[str(p["id"])] = p
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    out: list[UserAdminOut] = []
    for row in res.data or []:
        uid = str(row["user_id"])
        prof = profiles_map.get(uid, {})
        role = row.get("roles") or {}
        out.append(
            UserAdminOut(
                user_id=UUID(uid),
                email=prof.get("email"),
                full_name=prof.get("full_name"),
                role_id=UUID(str(row["role_id"])),
                role_name=role.get("name"),
                is_active=row.get("is_active", True),
            )
        )
    return out


@router.post("/assign-role", response_model=Message)
async def assign_role(
    body: AssignRoleBody,
    ctx: Annotated[TenantContext, Depends(require_permissions("users:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return Message(message="Role updated (demo — changes are in-memory only)")

    supabase = get_supabase()
    try:
        member = (
            supabase.table("company_members")
            .select("id")
            .eq("company_id", str(ctx.company_id))
            .eq("user_id", str(body.user_id))
            .limit(1)
            .execute()
        )
        if not member.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "User not in company")
        role = supabase.table("roles").select("id").eq("id", str(body.role_id)).limit(1).execute()
        if not role.data:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid role")
        supabase.table("company_members").update({"role_id": str(body.role_id)}).eq(
            "id", member.data[0]["id"]
        ).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="user.role_assigned",
        metadata={"target_user": str(body.user_id), "role_id": str(body.role_id)},
    )
    return Message(message="Role updated")


@router.get("/activity", response_model=list[ActivityLogOut])
async def activity_logs(
    ctx: Annotated[TenantContext, Depends(require_permissions("activity:read"))],
    limit: int = Query(100, le=500),
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return [
            ActivityLogOut(
                id=UUID(a["id"]),
                action=a["action"],
                resource_type=a.get("resource_type"),
                metadata=a.get("metadata") or {},
                created_at=a["created_at"],
            )
            for a in demo.get_activity()[:limit]
        ]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("activity_logs")
            .select("id, action, resource_type, metadata, created_at")
            .eq("company_id", str(ctx.company_id))
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    return [
        ActivityLogOut(
            id=UUID(r["id"]),
            action=r["action"],
            resource_type=r.get("resource_type"),
            metadata=r.get("metadata") or {},
            created_at=r["created_at"],
        )
        for r in (res.data or [])
    ]
