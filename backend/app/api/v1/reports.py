import csv
from io import StringIO
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext

router = APIRouter()


@router.get("/inventory.csv")
async def export_inventory_csv(
    ctx: Annotated[TenantContext, Depends(require_permissions("reports:read"))],
):
    settings = get_settings()

    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        products = demo.get_products()
    else:
        supabase = get_supabase()
        try:
            res = (
                supabase.table("products")
                .select("sku,name,category,price,stock_qty,low_stock_threshold,warehouse")
                .eq("company_id", str(ctx.company_id))
                .order("name")
                .execute()
            )
        except Exception as e:
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
        products = res.data or []

    buf = StringIO()
    w = csv.writer(buf)
    w.writerow(["sku", "name", "category", "price", "stock_qty", "low_stock_threshold", "warehouse"])
    for row in products:
        w.writerow([
            row.get("sku"), row.get("name"), row.get("category"),
            row.get("price"), row.get("stock_qty"),
            row.get("low_stock_threshold"), row.get("warehouse"),
        ])
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="hyglow-inventory.csv"'},
    )
