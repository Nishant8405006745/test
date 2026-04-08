from datetime import date, timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import DashboardKPIs

router = APIRouter()

# Demo chart data: last 6 months of monthly revenue vs expenses
DEMO_MONTHLY: list[dict] = [
    {"month": "Nov", "revenue": 125000, "expenses": 72000},
    {"month": "Dec", "revenue": 198000, "expenses": 88000},
    {"month": "Jan", "revenue": 154000, "expenses": 65000},
    {"month": "Feb", "revenue": 221000, "expenses": 91000},
    {"month": "Mar", "revenue": 179000, "expenses": 78000},
    {"month": "Apr", "revenue": 250750, "expenses": 95000},
]


@router.get("/kpis", response_model=DashboardKPIs)
async def kpis(ctx: Annotated[TenantContext, Depends(require_permissions("reports:read"))]):
    settings = get_settings()

    # Demo mode: return rich in-memory data — no Supabase call
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        products = demo.get_products()
        low = sum(
            1 for p in products
            if float(p["low_stock_threshold"]) > 0
            and float(p["stock_qty"]) <= float(p["low_stock_threshold"])
        )
        invoices = demo.get_invoices()
        revenue = sum(
            float(inv["total"])
            for inv in invoices
            if inv.get("status") in ("paid", "partial", "sent")
        )
        return DashboardKPIs(
            revenue=Decimal(str(revenue)),
            expenses=Decimal("95000"),
            sales_count=len(invoices),
            low_stock_products=low,
        )

    supabase = get_supabase()
    cid = str(ctx.company_id)
    start = (date.today() - timedelta(days=30)).isoformat()

    try:
        inv = (
            supabase.table("invoices")
            .select("total, status")
            .eq("company_id", cid)
            .gte("issue_date", start)
            .execute()
        )
    except Exception:
        inv = type("R", (), {"data": []})()

    revenue = Decimal("0")
    sales_count = 0
    for row in inv.data or []:
        if row.get("status") in ("paid", "partial", "sent"):
            revenue += Decimal(str(row.get("total") or 0))
            sales_count += 1

    try:
        tx = (
            supabase.table("transactions")
            .select("debit, credit")
            .eq("company_id", cid)
            .gte("entry_date", start)
            .execute()
        )
    except Exception:
        tx = type("R", (), {"data": []})()

    expenses = Decimal("0")
    for row in tx.data or []:
        expenses += Decimal(str(row.get("debit") or 0))

    try:
        prods = (
            supabase.table("products")
            .select("id, stock_qty, low_stock_threshold")
            .eq("company_id", cid)
            .execute()
        )
    except Exception:
        prods = type("R", (), {"data": []})()

    low = 0
    for row in prods.data or []:
        sq = Decimal(str(row.get("stock_qty") or 0))
        th = Decimal(str(row.get("low_stock_threshold") or 0))
        if th > 0 and sq <= th:
            low += 1

    return DashboardKPIs(
        revenue=revenue,
        expenses=expenses,
        sales_count=sales_count,
        low_stock_products=low,
    )


@router.get("/monthly")
async def monthly_chart(ctx: Annotated[TenantContext, Depends(require_permissions("reports:read"))]):
    """6-month revenue vs expenses chart data."""
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return DEMO_MONTHLY
    # For real mode, return empty list (extend later with real aggregation)
    return []
