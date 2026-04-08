import uuid as _uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import InventoryLogCreate, InventoryLogOut, ProductCreate, ProductOut, ProductUpdate
from app.services.rbac import log_activity

router = APIRouter()


def _parse_product(row: dict) -> ProductOut:
    return ProductOut(
        id=UUID(str(row["id"])),
        company_id=UUID(str(row["company_id"])),
        name=row["name"],
        sku=row["sku"],
        category=row.get("category"),
        unit=row.get("unit") or "pcs",
        price=Decimal(str(row.get("price") or 0)),
        cost=Decimal(str(row.get("cost") or 0)),
        stock_qty=Decimal(str(row.get("stock_qty") or 0)),
        low_stock_threshold=Decimal(str(row.get("low_stock_threshold") or 0)),
        hsn_sac=row.get("hsn_sac"),
        gst_rate=Decimal(str(row.get("gst_rate") or 0)),
        warehouse=row.get("warehouse"),
        meta=row.get("meta") or {},
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("/products", response_model=list[ProductOut])
async def list_products(
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:read"))],
    low_stock_only: bool = Query(False),
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        items = [_parse_product(p) for p in demo.get_products()]
        if low_stock_only:
            items = [p for p in items if p.low_stock_threshold > 0 and p.stock_qty <= p.low_stock_threshold]
        return items

    supabase = get_supabase()
    try:
        q = supabase.table("products").select("*").eq("company_id", str(ctx.company_id))
        res = q.order("name").execute()
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    items = [_parse_product(r) for r in (res.data or [])]
    if low_stock_only:
        items = [p for p in items if p.low_stock_threshold > 0 and p.stock_qty <= p.low_stock_threshold]
    return items


@router.get("/products/{product_id}", response_model=ProductOut)
async def get_product(
    product_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        for p in demo.get_products():
            if p["id"] == str(product_id):
                return _parse_product(p)
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")

    supabase = get_supabase()
    try:
        res = (
            supabase.table("products")
            .select("*")
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .limit(1)
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not res.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return _parse_product(res.data[0])


@router.post("/products", response_model=ProductOut)
async def create_product(
    body: ProductCreate,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        # Check for duplicate SKU in demo
        for p in demo.get_products():
            if p["sku"] == body.sku:
                raise HTTPException(status.HTTP_409_CONFLICT, "SKU already exists")
        now_str = datetime.now().isoformat()
        new_product = {
            "id": str(_uuid.uuid4()),
            "company_id": demo.DEMO_COMPANY_ID,
            "name": body.name,
            "sku": body.sku,
            "category": body.category,
            "unit": body.unit,
            "price": str(float(body.price)),
            "cost": str(float(body.cost)),
            "stock_qty": str(float(body.stock_qty)),
            "low_stock_threshold": str(float(body.low_stock_threshold)),
            "hsn_sac": body.hsn_sac,
            "gst_rate": str(float(body.gst_rate)),
            "warehouse": body.warehouse,
            "meta": {},
            "created_at": now_str,
            "updated_at": now_str,
        }
        demo.add_product(new_product)
        return _parse_product(new_product)

    supabase = get_supabase()
    try:
        dup = (
            supabase.table("products")
            .select("id")
            .eq("company_id", str(ctx.company_id))
            .eq("sku", body.sku)
            .execute()
        )
        if dup.data:
            raise HTTPException(status.HTTP_409_CONFLICT, "SKU already exists")
        row = {
            "company_id": str(ctx.company_id),
            "name": body.name,
            "sku": body.sku,
            "category": body.category,
            "unit": body.unit,
            "price": float(body.price),
            "cost": float(body.cost),
            "stock_qty": float(body.stock_qty),
            "low_stock_threshold": float(body.low_stock_threshold),
            "hsn_sac": body.hsn_sac,
            "gst_rate": float(body.gst_rate),
            "warehouse": body.warehouse,
        }
        ins = supabase.table("products").insert(row).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Insert failed")
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="product.created",
        resource_type="product",
        resource_id=UUID(ins.data[0]["id"]),
    )
    return _parse_product(ins.data[0])


@router.patch("/products/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: UUID,
    body: ProductUpdate,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        patch = body.model_dump(exclude_unset=True)
        conv = {k: float(v) if isinstance(v, Decimal) else v for k, v in patch.items() if v is not None}
        updated = demo.update_product(str(product_id), conv)
        if not updated:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
        return _parse_product(updated)

    supabase = get_supabase()
    try:
        existing = (
            supabase.table("products")
            .select("*")
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .limit(1)
            .execute()
        )
        if not existing.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
        patch = body.model_dump(exclude_unset=True)
        if not patch:
            return _parse_product(existing.data[0])
        conv: dict = {}
        for k, v in patch.items():
            if v is None:
                continue
            conv[k] = float(v) if isinstance(v, Decimal) else v
        if "sku" in conv:
            dup = (
                supabase.table("products")
                .select("id")
                .eq("company_id", str(ctx.company_id))
                .eq("sku", conv["sku"])
                .neq("id", str(product_id))
                .execute()
            )
            if dup.data:
                raise HTTPException(status.HTTP_409_CONFLICT, "SKU already exists")
        upd = (
            supabase.table("products")
            .update(conv)
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .execute()
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not upd.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Update failed")
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="product.updated",
        resource_type="product",
        resource_id=product_id,
    )
    return _parse_product(upd.data[0])


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        if not demo.delete_product(str(product_id)):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
        return

    supabase = get_supabase()
    try:
        res = (
            supabase.table("products")
            .delete()
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not res.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="product.deleted",
        resource_type="product",
        resource_id=product_id,
    )


@router.post("/stock-movement", response_model=InventoryLogOut)
async def stock_movement(
    body: InventoryLogCreate,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        found = next((p for p in demo.get_products() if p["id"] == str(body.product_id)), None)
        if not found:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
        current = float(found["stock_qty"])
        new_qty = current + float(body.change_qty)
        if new_qty < 0:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Insufficient stock")
        demo.adjust_stock(str(body.product_id), float(body.change_qty))
        now_str = datetime.now().isoformat()
        log_id = str(_uuid.uuid4())
        return InventoryLogOut(
            id=UUID(log_id),
            company_id=UUID(demo.DEMO_COMPANY_ID),
            product_id=body.product_id,
            change_qty=body.change_qty,
            reason=body.reason,
            reference_type=body.reference_type,
            reference_id=body.reference_id,
            created_by=UUID(demo.DEMO_USER_ID),
            created_at=now_str,
        )

    supabase = get_supabase()
    try:
        prod = (
            supabase.table("products")
            .select("id, stock_qty")
            .eq("id", str(body.product_id))
            .eq("company_id", str(ctx.company_id))
            .limit(1)
            .execute()
        )
        if not prod.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
        current = Decimal(str(prod.data[0]["stock_qty"] or 0))
        new_qty = current + body.change_qty
        if new_qty < 0:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Insufficient stock")
        supabase.table("products").update({"stock_qty": float(new_qty)}).eq(
            "id", str(body.product_id)
        ).execute()
        log_row = {
            "company_id": str(ctx.company_id),
            "product_id": str(body.product_id),
            "change_qty": float(body.change_qty),
            "reason": body.reason,
            "reference_type": body.reference_type,
            "reference_id": str(body.reference_id) if body.reference_id else None,
            "created_by": ctx.user_id,
        }
        ins = supabase.table("inventory_logs").insert(log_row).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Log insert failed")
    row = ins.data[0]
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="inventory.adjusted",
        resource_type="inventory_log",
        resource_id=UUID(row["id"]),
        metadata={"product_id": str(body.product_id), "change": str(body.change_qty)},
    )
    return InventoryLogOut(
        id=UUID(row["id"]),
        company_id=UUID(row["company_id"]),
        product_id=UUID(row["product_id"]),
        change_qty=Decimal(str(row["change_qty"])),
        reason=row["reason"],
        reference_type=row.get("reference_type"),
        reference_id=UUID(row["reference_id"]) if row.get("reference_id") else None,
        created_by=UUID(row["created_by"]) if row.get("created_by") else None,
        created_at=row["created_at"],
    )


@router.get("/logs", response_model=list[InventoryLogOut])
async def list_logs(
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:read"))],
    limit: int = Query(50, le=200),
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return []  # No logs in demo unless adjustments are made

    supabase = get_supabase()
    try:
        res = (
            supabase.table("inventory_logs")
            .select("*")
            .eq("company_id", str(ctx.company_id))
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    out: list[InventoryLogOut] = []
    for row in res.data or []:
        out.append(
            InventoryLogOut(
                id=UUID(row["id"]),
                company_id=UUID(row["company_id"]),
                product_id=UUID(row["product_id"]),
                change_qty=Decimal(str(row["change_qty"])),
                reason=row["reason"],
                reference_type=row.get("reference_type"),
                reference_id=UUID(row["reference_id"]) if row.get("reference_id") else None,
                created_by=UUID(row["created_by"]) if row.get("created_by") else None,
                created_at=row["created_at"],
            )
        )
    return out
