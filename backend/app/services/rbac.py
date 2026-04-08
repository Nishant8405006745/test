from typing import Any, Optional
from uuid import UUID

from fastapi import HTTPException, status
from supabase import Client

from app.models.tenant import TenantContext


async def get_member_context(
    supabase: Client, user_id: str, company_id: UUID
) -> Optional[TenantContext]:
    try:
        res = (
            supabase.table("company_members")
            .select("role_id, is_active, roles(name)")
            .eq("user_id", user_id)
            .eq("company_id", str(company_id))
            .eq("is_active", True)
            .limit(1)
            .execute()
        )
    except Exception:
        return None
    if not res.data:
        return None
    row = res.data[0]
    role = row.get("roles") or {}
    role_name = role.get("name") or "staff"

    role_id = row["role_id"]
    try:
        perm_res = (
            supabase.table("role_permissions")
            .select("permissions(code)")
            .eq("role_id", role_id)
            .execute()
        )
    except Exception:
        perm_res = type("R", (), {"data": []})()
    codes: set[str] = set()
    for p in perm_res.data or []:
        perm = p.get("permissions") or {}
        c = perm.get("code")
        if c:
            codes.add(c)

    return TenantContext(
        user_id=user_id,
        company_id=company_id,
        role_name=role_name,
        permissions=codes,
    )


class PermissionChecker:
    def __init__(self, permissions: set[str], role_name: str):
        self.permissions = permissions
        self.role_name = role_name

    def has(self, code: str) -> bool:
        if "admin:all" in self.permissions:
            return True
        if self.role_name in ("super_admin", "admin"):
            return True
        return code in self.permissions

    def require(self, *codes: str) -> None:
        for c in codes:
            if self.has(c):
                return
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")


async def log_activity(
    supabase: Client,
    *,
    company_id: Optional[UUID],
    user_id: Optional[str],
    action: str,
    resource_type: Optional[str] = None,
    resource_id: Optional[UUID] = None,
    metadata: Optional[dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> None:
    try:
        supabase.table("activity_logs").insert(
            {
                "company_id": str(company_id) if company_id else None,
                "user_id": user_id,
                "action": action,
                "resource_type": resource_type,
                "resource_id": str(resource_id) if resource_id else None,
                "metadata": metadata or {},
                "ip_address": ip_address,
            }
        ).execute()
    except Exception:
        # Never fail the main request if activity logging fails
        pass
