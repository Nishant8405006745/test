from datetime import date
from typing import Annotated, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.auth.deps import bearer_token, current_user_id
from app.config import get_settings
from app.db import get_supabase

router = APIRouter()


class UserProfileOut(BaseModel):
    model_config = ConfigDict(extra="ignore")

    user_id: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    joining_date: Optional[date] = None
    designation: Optional[str] = None


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=120)
    # Data URLs are long; avoid Field(max_length=…) so validation matches DB TEXT. Validator caps abuse.
    avatar_url: Optional[str] = Field(default=None)
    phone: Optional[str] = Field(default=None, max_length=30)
    department: Optional[str] = Field(default=None, max_length=120)
    joining_date: Optional[date] = None
    designation: Optional[str] = Field(default=None, max_length=120)

    @field_validator("avatar_url")
    @classmethod
    def avatar_url_not_huge(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and len(v) > 5_000_000:
            raise ValueError("avatar_url exceeds maximum allowed length")
        return v


@router.get("/me", response_model=UserProfileOut)
async def get_my_profile(
    token: Annotated[str, Depends(bearer_token)],
    user_id: Annotated[str, Depends(current_user_id)],
):
    settings = get_settings()
    if settings.demo_token_matches(token):
        return UserProfileOut(
            user_id=user_id,
            email="demo@hyglow.local",
            full_name="Demo User",
            department="Demo",
            designation="Demo Operator",
        )

    supabase = get_supabase()
    res = (
        supabase.table("profiles")
        .select("id, email, full_name, avatar_url, phone, department, joining_date, designation")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    row = (res.data or [{}])[0]
    return UserProfileOut(
        user_id=str(row.get("id") or user_id),
        email=row.get("email"),
        full_name=row.get("full_name"),
        avatar_url=row.get("avatar_url"),
        phone=row.get("phone"),
        department=row.get("department"),
        joining_date=row.get("joining_date"),
        designation=row.get("designation"),
    )


@router.patch("/me", response_model=UserProfileOut)
async def update_my_profile(
    body: UserProfileUpdate,
    token: Annotated[str, Depends(bearer_token)],
    user_id: Annotated[str, Depends(current_user_id)],
):
    settings = get_settings()
    patch = body.model_dump(exclude_unset=True)

    if settings.demo_token_matches(token):
        # Demo mode keeps fake state only; return merged response.
        return UserProfileOut(
            user_id=user_id,
            email="demo@hyglow.local",
            full_name=patch.get("full_name") or "Demo User",
            avatar_url=patch.get("avatar_url"),
            phone=patch.get("phone"),
            department=patch.get("department"),
            joining_date=patch.get("joining_date"),
            designation=patch.get("designation"),
        )

    supabase = get_supabase()
    if patch:
        try:
            existing = (
                supabase.table("profiles")
                .select("id")
                .eq("id", user_id)
                .limit(1)
                .execute()
            )
            if not (existing.data or []):
                supabase.table("profiles").insert({"id": user_id}).execute()
            supabase.table("profiles").update(patch).eq("id", user_id).execute()
        except Exception as e:
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                f"Could not update profile (check Supabase migrations and service_role key): {e}",
            ) from e

    res = (
        supabase.table("profiles")
        .select("id, email, full_name, avatar_url, phone, department, joining_date, designation")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    row = (res.data or [{}])[0]
    return UserProfileOut(
        user_id=str(row.get("id") or user_id),
        email=row.get("email"),
        full_name=row.get("full_name"),
        avatar_url=row.get("avatar_url"),
        phone=row.get("phone"),
        department=row.get("department"),
        joining_date=row.get("joining_date"),
        designation=row.get("designation"),
    )


@router.delete("/me")
async def delete_my_account(
    token: Annotated[str, Depends(bearer_token)],
    user_id: Annotated[str, Depends(current_user_id)],
):
    settings = get_settings()
    if settings.demo_token_matches(token):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Demo account cannot be deleted from backend.")

    supabase = get_supabase()

    # Collect user snapshot before deletion for audit
    profile = (
        supabase.table("profiles")
        .select("email, full_name")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    profile_row = (profile.data or [{}])[0]
    members = (
        supabase.table("company_members")
        .select("company_id")
        .eq("user_id", user_id)
        .execute()
    )
    company_ids = [m.get("company_id") for m in (members.data or []) if m.get("company_id")]

    try:
        supabase.table("deleted_accounts").insert(
            {
                "user_id": user_id,
                "email": profile_row.get("email"),
                "full_name": profile_row.get("full_name"),
                "deleted_by": "self",
                "reason": "user_requested",
                "source": "api",
                "company_ids": company_ids,
                "metadata": {"from": "DELETE /api/v1/users/me"},
            }
        ).execute()
    except Exception:
        # Keep deletion flow working even if archive table is missing.
        pass

    # Soft-disable memberships first so app access is revoked immediately.
    try:
        supabase.table("company_members").update({"is_active": False}).eq("user_id", user_id).execute()
    except Exception:
        pass

    # Delete Supabase auth user (requires service_role key)
    admin_url = settings.supabase_url.rstrip("/") + f"/auth/v1/admin/users/{user_id}"
    headers = {
        "apikey": settings.supabase_service_role_key,
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.delete(admin_url, headers=headers)
    except httpx.HTTPError as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Auth provider unavailable while deleting user: {e}",
        ) from e

    if resp.status_code not in (200, 204):
        detail = resp.text or "Failed to delete auth user"
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail)

    return {"ok": True, "deleted_user_id": user_id}
