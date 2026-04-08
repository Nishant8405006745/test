from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import current_user_id, require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import CompanyCreate, CompanyMemberOut, CompanyOut
from app.services.rbac import log_activity

router = APIRouter()


def _unwrap_embedded_company(c: Any) -> dict | None:
    """PostgREST may return embedded row as dict or single-element list."""
    if c is None:
        return None
    if isinstance(c, list):
        return c[0] if c else None
    if isinstance(c, dict):
        return c
    return None


def _company_row_to_out(row: dict) -> CompanyOut:
    """Normalize Supabase row so Pydantic never 500s on null JSONB / extra columns."""
    data = {k: v for k, v in row.items() if not k.startswith("_")}
    if data.get("settings") is None:
        data["settings"] = {}
    try:
        return CompanyOut.model_validate(data)
    except Exception as e:
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Invalid company data from database: {e}",
        ) from e


@router.get("/mine", response_model=list[CompanyOut])
async def list_my_companies(user_id: Annotated[str, Depends(current_user_id)]):
    settings = get_settings()
    # Demo mode: return in-memory company — no Supabase call needed
    if settings.demo_mode and user_id == settings.demo_user_id:
        return [_company_row_to_out(demo.DEMO_COMPANY)]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("company_members")
            .select("company_id, companies(*)")
            .eq("user_id", user_id)
            .eq("is_active", True)
            .execute()
        )
    except Exception as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Database error (service_role key and migration must be valid): {e}",
        ) from e
    out: list[CompanyOut] = []
    for row in res.data or []:
        c = _unwrap_embedded_company(row.get("companies"))
        if c:
            out.append(_company_row_to_out(c))
    return out


@router.post("", response_model=CompanyOut)
async def create_company(
    body: CompanyCreate,
    user_id: Annotated[str, Depends(current_user_id)],
):
    settings = get_settings()
    if settings.demo_mode and user_id == settings.demo_user_id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Demo mode already has a company. Use the dashboard — no need to create one.",
        )
    supabase = get_supabase()
    try:
        existing = supabase.table("companies").select("id").eq("slug", body.slug).execute()
        if existing.data:
            raise HTTPException(status.HTTP_409_CONFLICT, "Slug already taken")
        ins = (
            supabase.table("companies")
            .insert(
                {
                    "name": body.name,
                    "slug": body.slug,
                    "gstin": body.gstin,
                    "address": body.address,
                    "plan": body.plan,
                }
            )
            .execute()
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Database error while creating company: {e}",
        ) from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Create failed")
    company = ins.data[0]
    cid = company["id"]
    try:
        admin_role = (
            supabase.table("roles").select("id").eq("name", "admin").limit(1).execute()
        )
        if not admin_role.data:
            raise HTTPException(
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "Admin role missing — run SQL migration in Supabase",
            )
        role_id = admin_role.data[0]["id"]
        supabase.table("company_members").insert(
            {"company_id": cid, "user_id": user_id, "role_id": role_id}
        ).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Could not attach you as admin (check company_members FK and auth user id): {e}",
        ) from e
    await log_activity(
        supabase,
        company_id=UUID(cid),
        user_id=user_id,
        action="company.created",
        resource_type="company",
        resource_id=UUID(cid),
    )
    return _company_row_to_out(company)


@router.get("/{company_id}/members", response_model=list[CompanyMemberOut])
async def list_members(
    company_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("users:read"))],
):
    if ctx.company_id != company_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Company mismatch")

    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return [
            CompanyMemberOut(
                id=UUID("00000000-0000-4000-8005-000000000001"),
                company_id=company_id,
                user_id=UUID(u["user_id"]),
                role_id=UUID(u["role_id"]),
                is_active=u["is_active"],
                role_name=u["role_name"],
            )
            for u in demo.DEMO_USERS
        ]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("company_members")
            .select("id, company_id, user_id, role_id, is_active, roles(name)")
            .eq("company_id", str(company_id))
            .execute()
        )
    except Exception as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Database error listing members: {e}",
        ) from e
    out: list[CompanyMemberOut] = []
    for row in res.data or []:
        role = row.get("roles") or {}
        out.append(
            CompanyMemberOut(
                id=UUID(str(row["id"])),
                company_id=UUID(str(row["company_id"])),
                user_id=UUID(str(row["user_id"])),
                role_id=UUID(str(row["role_id"])),
                is_active=bool(row.get("is_active", True)),
                role_name=role.get("name"),
            )
        )
    return out
