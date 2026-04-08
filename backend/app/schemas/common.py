from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Message(BaseModel):
    message: str


class CompanyBase(BaseModel):
    name: str
    slug: str
    gstin: Optional[str] = None
    address: Optional[str] = None
    plan: str = "free"


class CompanyCreate(CompanyBase):
    pass


class CompanyOut(CompanyBase):
    model_config = ConfigDict(from_attributes=True, extra="ignore")

    id: UUID
    plan_expires_at: Optional[datetime] = None
    settings: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime

    @field_validator("settings", mode="before")
    @classmethod
    def settings_none_to_dict(cls, v: Any) -> Any:
        if v is None:
            return {}
        return v


class CompanyMemberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    user_id: UUID
    role_id: UUID
    role_name: Optional[str] = None
    is_active: bool


class ProductBase(BaseModel):
    name: str
    sku: str
    category: Optional[str] = None
    unit: str = "pcs"
    price: Decimal = Decimal("0")
    cost: Decimal = Decimal("0")
    stock_qty: Decimal = Decimal("0")
    low_stock_threshold: Decimal = Decimal("0")
    hsn_sac: Optional[str] = None
    gst_rate: Decimal = Decimal("0")
    warehouse: Optional[str] = None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sku: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    price: Optional[Decimal] = None
    cost: Optional[Decimal] = None
    low_stock_threshold: Optional[Decimal] = None
    hsn_sac: Optional[str] = None
    gst_rate: Optional[Decimal] = None
    warehouse: Optional[str] = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    meta: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class InventoryLogCreate(BaseModel):
    product_id: UUID
    change_qty: Decimal
    reason: str = "adjustment"
    reference_type: Optional[str] = None
    reference_id: Optional[UUID] = None


class InventoryLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    product_id: UUID
    change_qty: Decimal
    reason: str
    reference_type: Optional[str] = None
    reference_id: Optional[UUID] = None
    created_by: Optional[UUID] = None
    created_at: datetime


class CustomerCreate(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    billing_address: Optional[str] = None
    shipping_address: Optional[str] = None


class CustomerOut(CustomerCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    created_at: datetime
    updated_at: datetime


class InvoiceItemIn(BaseModel):
    product_id: Optional[UUID] = None
    description: str
    quantity: Decimal = Decimal("1")
    unit_price: Decimal
    tax_rate: Decimal = Decimal("0")


class InvoiceCreate(BaseModel):
    customer_id: Optional[UUID] = None
    invoice_number: str
    issue_date: date
    due_date: Optional[date] = None
    status: str = "draft"
    notes: Optional[str] = None
    items: list[InvoiceItemIn] = Field(default_factory=list)


class InvoiceItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    invoice_id: UUID
    product_id: Optional[UUID] = None
    description: str
    quantity: Decimal
    unit_price: Decimal
    tax_rate: Decimal
    line_total: Decimal


class InvoiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    company_id: UUID
    customer_id: Optional[UUID] = None
    invoice_number: str
    status: str
    issue_date: date
    due_date: Optional[date] = None
    subtotal: Decimal
    tax_amount: Decimal
    total: Decimal
    currency: str
    notes: Optional[str] = None
    created_at: datetime


class DashboardKPIs(BaseModel):
    revenue: Decimal
    expenses: Decimal
    sales_count: int
    low_stock_products: int


class ActivityLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    action: str
    resource_type: Optional[str] = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime


class UserAdminOut(BaseModel):
    user_id: UUID
    email: Optional[str] = None
    full_name: Optional[str] = None
    role_id: UUID
    role_name: Optional[str] = None
    is_active: bool


class AssignRoleBody(BaseModel):
    user_id: UUID
    role_id: UUID
