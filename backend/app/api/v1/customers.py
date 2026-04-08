from datetime import datetime
from typing import Annotated
from uuid import UUID
import uuid as _uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import CustomerCreate, CustomerOut
from app.services.rbac import log_activity

router = APIRouter()

DEMO_CUSTOMERS: list[dict] = [
    {
        "id": "00000000-0000-4000-8006-000000000001",
        "company_id": demo.DEMO_COMPANY_ID,
        "name": "Acme Technologies Pvt Ltd",
        "email": "purchase@acme.example",
        "phone": "+91 98765 43210",
        "gstin": "27AABCU9603R1ZX",
        "billing_address": "Plot 12, MIDC, Pune 411018",
        "shipping_address": "Plot 12, MIDC, Pune 411018",
        "created_at": "2025-01-15T10:00:00",
        "updated_at": "2025-01-15T10:00:00",
    },
    {
        "id": "00000000-0000-4000-8006-000000000002",
        "company_id": demo.DEMO_COMPANY_ID,
        "name": "Bright Solutions LLC",
        "email": "admin@bright.example",
        "phone": "+91 99887 66554",
        "gstin": None,
        "billing_address": "7, MG Road, Bengaluru 560001",
        "shipping_address": None,
        "created_at": "2025-02-10T09:30:00",
        "updated_at": "2025-02-10T09:30:00",
    },
    {
        "id": "00000000-0000-4000-8006-000000000003",
        "company_id": demo.DEMO_COMPANY_ID,
        "name": "CloudNine Retail",
        "email": "orders@cloudnine.example",
        "phone": "+91 80012 34567",
        "gstin": "07AAACG1234D1Z5",
        "billing_address": "B-22, Connaught Place, New Delhi 110001",
        "shipping_address": "B-22, Connaught Place, New Delhi 110001",
        "created_at": "2025-03-01T11:00:00",
        "updated_at": "2025-03-01T11:00:00",
    },
]
_demo_customers = list(DEMO_CUSTOMERS)


def _cust(row: dict) -> CustomerOut:
    return CustomerOut(
        id=UUID(str(row["id"])),
        company_id=UUID(str(row["company_id"])),
        name=row["name"],
        email=row.get("email"),
        phone=row.get("phone"),
        gstin=row.get("gstin"),
        billing_address=row.get("billing_address"),
        shipping_address=row.get("shipping_address"),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("", response_model=list[CustomerOut])
async def list_customers(
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return [_cust(r) for r in _demo_customers]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("customers")
            .select("*")
            .eq("company_id", str(ctx.company_id))
            .order("name")
            .limit(500)
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    return [_cust(r) for r in (res.data or [])]


@router.post("", response_model=CustomerOut)
async def create_customer(
    body: CustomerCreate,
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        now_str = datetime.now().isoformat()
        new_cust = {
            "id": str(_uuid.uuid4()),
            "company_id": demo.DEMO_COMPANY_ID,
            "name": body.name,
            "email": body.email,
            "phone": body.phone,
            "gstin": body.gstin,
            "billing_address": body.billing_address,
            "shipping_address": body.shipping_address,
            "created_at": now_str,
            "updated_at": now_str,
        }
        _demo_customers.append(new_cust)
        return _cust(new_cust)

    supabase = get_supabase()
    try:
        ins = (
            supabase.table("customers")
            .insert(
                {
                    "company_id": str(ctx.company_id),
                    "name": body.name,
                    "email": body.email,
                    "phone": body.phone,
                    "gstin": body.gstin,
                    "billing_address": body.billing_address,
                    "shipping_address": body.shipping_address,
                }
            )
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Insert failed")
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="customer.created",
        resource_type="customer",
        resource_id=UUID(ins.data[0]["id"]),
    )
    return _cust(ins.data[0])
