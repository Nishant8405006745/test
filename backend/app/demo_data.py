"""
In-memory mock data for DEMO_MODE=true.
No Supabase connection or service role key required for demo.
All mutations (add product, create invoice, etc.) are stored in-memory
and reset when the backend restarts.
"""
from datetime import datetime, date, timedelta
from typing import Any
from uuid import UUID

DEMO_COMPANY_ID = "00000000-0000-4000-8000-0000000000c0"
DEMO_USER_ID = "00000000-0000-4000-8000-0000000000d1"

_now = datetime.now()
_today = date.today()

DEMO_COMPANY: dict[str, Any] = {
    "id": DEMO_COMPANY_ID,
    "name": "Hyglow Demo Co.",
    "slug": "demo-hyglow-000c0",
    "gstin": "29GGGGG1314R9Z6",
    "address": "5th Floor, Tech Park, Andheri East, Mumbai – 400069",
    "plan": "pro",
    "settings": {},
    "plan_expires_at": None,
    "created_at": "2025-01-01T00:00:00",
}

_DEMO_PRODUCTS_SEED: list[dict[str, Any]] = [
    {
        "id": "00000000-0000-4000-8001-000000000001",
        "company_id": DEMO_COMPANY_ID,
        "name": "Laptop Pro 15 (Core i7)",
        "sku": "LAP-PRO-15",
        "category": "Electronics",
        "unit": "pcs",
        "price": "75000.00",
        "cost": "60000.00",
        "stock_qty": "45.000",
        "low_stock_threshold": "10.000",
        "gst_rate": "18.00",
        "hsn_sac": "8471",
        "warehouse": "Main Warehouse",
        "meta": {},
        "created_at": (_now - timedelta(days=90)).isoformat(),
        "updated_at": (_now - timedelta(days=5)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8001-000000000002",
        "company_id": DEMO_COMPANY_ID,
        "name": "Office Chair Ergonomic",
        "sku": "OFC-CHR-001",
        "category": "Furniture",
        "unit": "pcs",
        "price": "12500.00",
        "cost": "8500.00",
        "stock_qty": "22.000",
        "low_stock_threshold": "5.000",
        "gst_rate": "18.00",
        "hsn_sac": "9401",
        "warehouse": "Main Warehouse",
        "meta": {},
        "created_at": (_now - timedelta(days=80)).isoformat(),
        "updated_at": (_now - timedelta(days=10)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8001-000000000003",
        "company_id": DEMO_COMPANY_ID,
        "name": "Wireless Mouse BT500",
        "sku": "ACC-MSE-BT5",
        "category": "Accessories",
        "unit": "pcs",
        "price": "1299.00",
        "cost": "750.00",
        "stock_qty": "7.000",
        "low_stock_threshold": "10.000",
        "gst_rate": "12.00",
        "hsn_sac": "8471",
        "warehouse": "Main Warehouse",
        "meta": {},
        "created_at": (_now - timedelta(days=60)).isoformat(),
        "updated_at": (_now - timedelta(days=2)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8001-000000000004",
        "company_id": DEMO_COMPANY_ID,
        "name": "A4 Paper Ream (500 Sheets)",
        "sku": "STN-A4-500",
        "category": "Stationery",
        "unit": "ream",
        "price": "350.00",
        "cost": "220.00",
        "stock_qty": "150.000",
        "low_stock_threshold": "20.000",
        "gst_rate": "12.00",
        "hsn_sac": "4802",
        "warehouse": "Store Room",
        "meta": {},
        "created_at": (_now - timedelta(days=45)).isoformat(),
        "updated_at": (_now - timedelta(days=1)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8001-000000000005",
        "company_id": DEMO_COMPANY_ID,
        "name": "USB-C Hub 7-in-1",
        "sku": "ACC-HUB-7C1",
        "category": "Accessories",
        "unit": "pcs",
        "price": "2499.00",
        "cost": "1500.00",
        "stock_qty": "3.000",
        "low_stock_threshold": "5.000",
        "gst_rate": "18.00",
        "hsn_sac": "8471",
        "warehouse": "Main Warehouse",
        "meta": {},
        "created_at": (_now - timedelta(days=30)).isoformat(),
        "updated_at": (_now - timedelta(hours=12)).isoformat(),
    },
]

_DEMO_INVOICES_SEED: list[dict[str, Any]] = [
    {
        "id": "00000000-0000-4000-8002-000000000001",
        "company_id": DEMO_COMPANY_ID,
        "customer_id": None,
        "invoice_number": "INV-2025-0001",
        "status": "paid",
        "issue_date": (_today - timedelta(days=28)).isoformat(),
        "due_date": (_today - timedelta(days=14)).isoformat(),
        "subtotal": "150000.00",
        "tax_amount": "27000.00",
        "total": "177000.00",
        "currency": "INR",
        "notes": "2× Laptop Pro 15",
        "created_at": (_now - timedelta(days=28)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8002-000000000002",
        "company_id": DEMO_COMPANY_ID,
        "customer_id": None,
        "invoice_number": "INV-2025-0002",
        "status": "sent",
        "issue_date": (_today - timedelta(days=18)).isoformat(),
        "due_date": (_today - timedelta(days=4)).isoformat(),
        "subtotal": "62500.00",
        "tax_amount": "11250.00",
        "total": "73750.00",
        "currency": "INR",
        "notes": "5× Office Chair",
        "created_at": (_now - timedelta(days=18)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8002-000000000003",
        "company_id": DEMO_COMPANY_ID,
        "customer_id": None,
        "invoice_number": "INV-2025-0003",
        "status": "draft",
        "issue_date": (_today - timedelta(days=5)).isoformat(),
        "due_date": (_today + timedelta(days=25)).isoformat(),
        "subtotal": "24980.00",
        "tax_amount": "4496.40",
        "total": "29476.40",
        "currency": "INR",
        "notes": "Accessories bundle",
        "created_at": (_now - timedelta(days=5)).isoformat(),
    },
]

DEMO_ROLES: list[dict[str, Any]] = [
    {"id": "00000000-0000-4000-8003-000000000001", "name": "super_admin", "description": "Full system access"},
    {"id": "00000000-0000-4000-8003-000000000002", "name": "admin", "description": "Company admin"},
    {"id": "00000000-0000-4000-8003-000000000003", "name": "manager", "description": "Manager"},
    {"id": "00000000-0000-4000-8003-000000000004", "name": "accountant", "description": "Finance access"},
    {"id": "00000000-0000-4000-8003-000000000005", "name": "staff", "description": "Basic access"},
]

DEMO_USERS: list[dict[str, Any]] = [
    {
        "user_id": DEMO_USER_ID,
        "email": "demo@hyglow.app",
        "full_name": "Demo Admin",
        "role_id": "00000000-0000-4000-8003-000000000001",
        "role_name": "super_admin",
        "is_active": True,
    },
    {
        "user_id": "00000000-0000-4000-8000-0000000000d2",
        "email": "manager@hyglow.app",
        "full_name": "Ravi Sharma",
        "role_id": "00000000-0000-4000-8003-000000000003",
        "role_name": "manager",
        "is_active": True,
    },
    {
        "user_id": "00000000-0000-4000-8000-0000000000d3",
        "email": "accounts@hyglow.app",
        "full_name": "Priya Patel",
        "role_id": "00000000-0000-4000-8003-000000000004",
        "role_name": "accountant",
        "is_active": True,
    },
]

DEMO_ACTIVITY: list[dict[str, Any]] = [
    {
        "id": "00000000-0000-4000-8004-000000000001",
        "action": "invoice.created",
        "resource_type": "invoice",
        "metadata": {"invoice_number": "INV-2025-0003"},
        "created_at": (_now - timedelta(hours=2)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8004-000000000002",
        "action": "inventory.adjusted",
        "resource_type": "inventory_log",
        "metadata": {"product_id": "00000000-0000-4000-8001-000000000003", "change": "-3"},
        "created_at": (_now - timedelta(hours=5)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8004-000000000003",
        "action": "invoice.created",
        "resource_type": "invoice",
        "metadata": {"invoice_number": "INV-2025-0002"},
        "created_at": (_now - timedelta(days=18)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8004-000000000004",
        "action": "product.created",
        "resource_type": "product",
        "metadata": {"name": "USB-C Hub 7-in-1"},
        "created_at": (_now - timedelta(days=30)).isoformat(),
    },
    {
        "id": "00000000-0000-4000-8004-000000000005",
        "action": "invoice.created",
        "resource_type": "invoice",
        "metadata": {"invoice_number": "INV-2025-0001"},
        "created_at": (_now - timedelta(days=28)).isoformat(),
    },
]

# Mutable in-memory state (resets on server restart)
_demo_products: list[dict[str, Any]] = list(_DEMO_PRODUCTS_SEED)
_demo_invoices: list[dict[str, Any]] = list(_DEMO_INVOICES_SEED)
_demo_activity: list[dict[str, Any]] = list(DEMO_ACTIVITY)
_demo_inv_counter: list[int] = [4]  # next invoice number suffix


def is_demo_ctx(ctx_user_id: str) -> bool:
    return ctx_user_id == DEMO_USER_ID


def get_products() -> list[dict]:
    return list(_demo_products)


def add_product(product: dict) -> dict:
    _demo_products.append(product)
    _add_activity("product.created", "product", {"name": product["name"]})
    return product


def update_product(product_id: str, updates: dict) -> dict | None:
    for i, p in enumerate(_demo_products):
        if p["id"] == product_id:
            _demo_products[i] = {**p, **updates, "updated_at": datetime.now().isoformat()}
            return _demo_products[i]
    return None


def delete_product(product_id: str) -> bool:
    for i, p in enumerate(_demo_products):
        if p["id"] == product_id:
            _demo_products.pop(i)
            return True
    return False


def adjust_stock(product_id: str, delta: float) -> dict | None:
    for i, p in enumerate(_demo_products):
        if p["id"] == product_id:
            new_qty = float(p["stock_qty"]) + delta
            _demo_products[i] = {**p, "stock_qty": f"{new_qty:.3f}", "updated_at": datetime.now().isoformat()}
            return _demo_products[i]
    return None


def get_invoices() -> list[dict]:
    return list(_demo_invoices)


def add_invoice(invoice: dict) -> dict:
    _demo_inv_counter[0] += 1
    _demo_invoices.insert(0, invoice)
    _add_activity("invoice.created", "invoice", {"invoice_number": invoice["invoice_number"]})
    return invoice


def next_invoice_number() -> str:
    n = _demo_inv_counter[0] + 1
    return f"INV-2025-{n:04d}"


def get_activity() -> list[dict]:
    return list(_demo_activity)


def _add_activity(action: str, resource_type: str, metadata: dict) -> None:
    import uuid
    _demo_activity.insert(
        0,
        {
            "id": str(uuid.uuid4()),
            "action": action,
            "resource_type": resource_type,
            "metadata": metadata,
            "created_at": datetime.now().isoformat(),
        },
    )
