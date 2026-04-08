from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field

from app.auth.deps import require_permissions
from app.db import get_supabase
from app.models.tenant import TenantContext

router = APIRouter()


class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=4, max_length=4000)
    price: Decimal = Field(ge=0)
    stock: int = Field(ge=0)
    image_url: str = Field(max_length=2000)
    image_urls: list[str] = Field(default_factory=list, max_length=5)
    category: Literal["LED", "Smart", "Tube", "Decorative", "Industrial"]
    wattage: int = Field(gt=0, le=5000)
    color: Literal["Warm", "Cool", "RGB"]
    voltage: str = Field(min_length=2, max_length=60)
    lifespan_hours: int = Field(gt=0, le=200000)
    energy_rating: str = Field(min_length=1, max_length=10)
    availability: Literal["in_stock", "out_of_stock"] = "in_stock"
    rating: Optional[Decimal] = Field(default=None, ge=0, le=5)
    discount_percent: Optional[int] = Field(default=None, ge=0, le=95)
    is_best_seller: bool = False
    is_new: bool = False


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    description: Optional[str] = Field(default=None, min_length=4, max_length=4000)
    price: Optional[Decimal] = Field(default=None, ge=0)
    stock: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = Field(default=None, max_length=2000)
    image_urls: Optional[list[str]] = Field(default=None, max_length=5)
    category: Optional[Literal["LED", "Smart", "Tube", "Decorative", "Industrial"]] = None
    wattage: Optional[int] = Field(default=None, gt=0, le=5000)
    color: Optional[Literal["Warm", "Cool", "RGB"]] = None
    voltage: Optional[str] = Field(default=None, min_length=2, max_length=60)
    lifespan_hours: Optional[int] = Field(default=None, gt=0, le=200000)
    energy_rating: Optional[str] = Field(default=None, min_length=1, max_length=10)
    availability: Optional[Literal["in_stock", "out_of_stock"]] = None
    rating: Optional[Decimal] = Field(default=None, ge=0, le=5)
    discount_percent: Optional[int] = Field(default=None, ge=0, le=95)
    is_best_seller: Optional[bool] = None
    is_new: Optional[bool] = None


class ProductOut(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    name: str
    description: str
    price: Decimal
    stock: int
    image_url: str
    image_urls: list[str] = Field(default_factory=list)
    category: str
    wattage: int
    color: str
    voltage: str
    lifespan_hours: int
    energy_rating: str
    availability: str
    rating: Optional[Decimal] = None
    discount_percent: Optional[int] = None
    is_best_seller: bool = False
    is_new: bool = False
    created_at: datetime


class ProductListOut(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int


def _row_to_out(row: dict) -> ProductOut:
    return ProductOut(
        id=row["id"],
        name=row["name"],
        description=row["description"],
        price=Decimal(str(row["price"])),
        stock=int(row["stock"]),
        image_url=row["image_url"],
        image_urls=row.get("image_urls") or [],
        category=row["category"],
        wattage=int(row["wattage"]),
        color=row["color"],
        voltage=row["voltage"],
        lifespan_hours=int(row["lifespan_hours"]),
        energy_rating=row["energy_rating"],
        availability=row["availability"],
        rating=Decimal(str(row["rating"])) if row.get("rating") is not None else None,
        discount_percent=row.get("discount_percent"),
        is_best_seller=bool(row.get("is_best_seller")),
        is_new=bool(row.get("is_new")),
        created_at=row["created_at"],
    )


@router.get("", response_model=ProductListOut)
async def list_products(
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:read"))],
    q: str = Query(default="", max_length=100),
    category: Optional[str] = Query(default=None),
    min_price: Optional[Decimal] = Query(default=None, ge=0),
    max_price: Optional[Decimal] = Query(default=None, ge=0),
    wattage: Optional[int] = Query(default=None, gt=0),
    color: Optional[str] = Query(default=None),
    in_stock: Optional[bool] = Query(default=None),
    sort: Literal["price_asc", "price_desc", "newest"] = Query(default="newest"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=48),
):
    supabase = get_supabase()
    start = (page - 1) * page_size
    end = start + page_size - 1
    try:
        count_q = (
            supabase.table("catalog_products")
            .select("id", count="exact")
            .eq("company_id", str(ctx.company_id))
        )
        data_q = (
            supabase.table("catalog_products")
            .select("*")
            .eq("company_id", str(ctx.company_id))
        )
        if q:
            count_q = count_q.ilike("name", f"%{q}%")
            data_q = data_q.ilike("name", f"%{q}%")
        if category:
            count_q = count_q.eq("category", category)
            data_q = data_q.eq("category", category)
        if min_price is not None:
            count_q = count_q.gte("price", float(min_price))
            data_q = data_q.gte("price", float(min_price))
        if max_price is not None:
            count_q = count_q.lte("price", float(max_price))
            data_q = data_q.lte("price", float(max_price))
        if wattage is not None:
            count_q = count_q.eq("wattage", wattage)
            data_q = data_q.eq("wattage", wattage)
        if color:
            count_q = count_q.eq("color", color)
            data_q = data_q.eq("color", color)
        if in_stock is True:
            count_q = count_q.eq("availability", "in_stock")
            data_q = data_q.eq("availability", "in_stock")
        if sort == "price_asc":
            data_q = data_q.order("price", desc=False)
        elif sort == "price_desc":
            data_q = data_q.order("price", desc=True)
        else:
            data_q = data_q.order("created_at", desc=True)

        total_res = count_q.execute()
        data_res = data_q.range(start, end).execute()
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    return ProductListOut(
        items=[_row_to_out(r) for r in (data_res.data or [])],
        total=total_res.count or 0,
        page=page,
        page_size=page_size,
    )


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(
    product_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:read"))],
):
    supabase = get_supabase()
    try:
        res = (
            supabase.table("catalog_products")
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
    return _row_to_out(res.data[0])


@router.post("", response_model=ProductOut)
async def create_product(
    body: ProductIn,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    supabase = get_supabase()
    row = body.model_dump()
    row["company_id"] = str(ctx.company_id)
    row["price"] = float(row["price"])
    if row.get("rating") is not None:
        row["rating"] = float(row["rating"])
    row["image_urls"] = row["image_urls"][:5]
    if row["image_url"] not in row["image_urls"]:
        row["image_urls"] = [row["image_url"], *row["image_urls"]][:5]
    try:
        ins = supabase.table("catalog_products").insert(row).execute()
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Insert failed")
    return _row_to_out(ins.data[0])


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: UUID,
    body: ProductUpdate,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    patch = body.model_dump(exclude_unset=True)
    if not patch:
        return await get_product(product_id, ctx)
    if "price" in patch and patch["price"] is not None:
        patch["price"] = float(patch["price"])
    if "rating" in patch and patch["rating"] is not None:
        patch["rating"] = float(patch["rating"])
    if "image_urls" in patch and patch["image_urls"] is not None:
        patch["image_urls"] = patch["image_urls"][:5]
    if patch.get("image_url") and isinstance(patch.get("image_urls"), list):
        if patch["image_url"] not in patch["image_urls"]:
            patch["image_urls"] = [patch["image_url"], *patch["image_urls"]][:5]

    supabase = get_supabase()
    try:
        upd = (
            supabase.table("catalog_products")
            .update(patch)
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not upd.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return _row_to_out(upd.data[0])


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("inventory:write"))],
):
    supabase = get_supabase()
    try:
        res = (
            supabase.table("catalog_products")
            .delete()
            .eq("id", str(product_id))
            .eq("company_id", str(ctx.company_id))
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not res.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return
