import uuid as _uuid
from datetime import date, datetime
from decimal import Decimal
from io import BytesIO
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.auth.deps import require_permissions, tenant_context
from app.config import get_settings
from app.db import get_supabase
from app import demo_data as demo
from app.models.tenant import TenantContext
from app.schemas.common import InvoiceCreate, InvoiceItemOut, InvoiceOut
from app.services.rbac import log_activity

router = APIRouter()


def _line_total(qty: Decimal, unit: Decimal, tax_rate: Decimal) -> Decimal:
    base = qty * unit
    tax = (base * tax_rate) / Decimal("100")
    return base + tax


def _row_to_invoice(row: dict) -> InvoiceOut:
    return InvoiceOut(
        id=UUID(str(row["id"])),
        company_id=UUID(str(row["company_id"])),
        customer_id=UUID(str(row["customer_id"])) if row.get("customer_id") else None,
        invoice_number=row["invoice_number"],
        status=row["status"],
        issue_date=row["issue_date"] if isinstance(row["issue_date"], date) else date.fromisoformat(str(row["issue_date"])),
        due_date=date.fromisoformat(str(row["due_date"])) if row.get("due_date") else None,
        subtotal=Decimal(str(row.get("subtotal") or 0)),
        tax_amount=Decimal(str(row.get("tax_amount") or 0)),
        total=Decimal(str(row.get("total") or 0)),
        currency=row.get("currency") or "INR",
        notes=row.get("notes"),
        created_at=row["created_at"],
    )


@router.get("", response_model=list[InvoiceOut])
async def list_invoices(
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return [_row_to_invoice(r) for r in demo.get_invoices()]

    supabase = get_supabase()
    try:
        res = (
            supabase.table("invoices")
            .select("*")
            .eq("company_id", str(ctx.company_id))
            .order("issue_date", desc=True)
            .limit(100)
            .execute()
        )
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    return [_row_to_invoice(row) for row in (res.data or [])]


@router.post("", response_model=InvoiceOut)
async def create_invoice(
    body: InvoiceCreate,
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:write"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        for inv in demo.get_invoices():
            if inv["invoice_number"] == body.invoice_number:
                raise HTTPException(status.HTTP_409_CONFLICT, "Invoice number exists")
        subtotal = Decimal("0")
        tax_amount = Decimal("0")
        for it in body.items:
            base = it.quantity * it.unit_price
            tax = (base * it.tax_rate) / Decimal("100")
            subtotal += base
            tax_amount += tax
        total = subtotal + tax_amount
        now_str = datetime.now().isoformat()
        new_inv: dict = {
            "id": str(_uuid.uuid4()),
            "company_id": demo.DEMO_COMPANY_ID,
            "customer_id": str(body.customer_id) if body.customer_id else None,
            "invoice_number": body.invoice_number,
            "status": body.status,
            "issue_date": body.issue_date.isoformat(),
            "due_date": body.due_date.isoformat() if body.due_date else None,
            "subtotal": str(float(subtotal)),
            "tax_amount": str(float(tax_amount)),
            "total": str(float(total)),
            "currency": "INR",
            "notes": body.notes,
            "created_at": now_str,
        }
        demo.add_invoice(new_inv)
        return _row_to_invoice(new_inv)

    supabase = get_supabase()
    try:
        dup = (
            supabase.table("invoices")
            .select("id")
            .eq("company_id", str(ctx.company_id))
            .eq("invoice_number", body.invoice_number)
            .execute()
        )
        if dup.data:
            raise HTTPException(status.HTTP_409_CONFLICT, "Invoice number exists")

        subtotal = Decimal("0")
        tax_amount = Decimal("0")
        items_rows: list[dict] = []
        for it in body.items:
            base = it.quantity * it.unit_price
            tax = (base * it.tax_rate) / Decimal("100")
            line = base + tax
            subtotal += base
            tax_amount += tax
            items_rows.append(
                {
                    "description": it.description,
                    "quantity": float(it.quantity),
                    "unit_price": float(it.unit_price),
                    "tax_rate": float(it.tax_rate),
                    "line_total": float(line),
                    "product_id": str(it.product_id) if it.product_id else None,
                }
            )
        total = subtotal + tax_amount

        inv_row = {
            "company_id": str(ctx.company_id),
            "customer_id": str(body.customer_id) if body.customer_id else None,
            "invoice_number": body.invoice_number,
            "status": body.status,
            "issue_date": body.issue_date.isoformat(),
            "due_date": body.due_date.isoformat() if body.due_date else None,
            "subtotal": float(subtotal),
            "tax_amount": float(tax_amount),
            "total": float(total),
            "notes": body.notes,
            "created_by": ctx.user_id,
        }
        ins = supabase.table("invoices").insert(inv_row).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    if not ins.data:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Invoice insert failed")
    inv = ins.data[0]
    inv_id = inv["id"]
    for r in items_rows:
        r["invoice_id"] = inv_id
    if items_rows:
        try:
            supabase.table("invoice_items").insert(items_rows).execute()
        except Exception:
            pass
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="invoice.created",
        resource_type="invoice",
        resource_id=UUID(inv_id),
    )
    return _row_to_invoice(inv)


@router.get("/{invoice_id}/items", response_model=list[InvoiceItemOut])
async def invoice_items(
    invoice_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        return []  # Demo: no line items stored

    supabase = get_supabase()
    try:
        parent = (
            supabase.table("invoices")
            .select("id")
            .eq("id", str(invoice_id))
            .eq("company_id", str(ctx.company_id))
            .limit(1)
            .execute()
        )
        if not parent.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invoice not found")
        res = supabase.table("invoice_items").select("*").eq("invoice_id", str(invoice_id)).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e
    out: list[InvoiceItemOut] = []
    for row in res.data or []:
        out.append(
            InvoiceItemOut(
                id=UUID(row["id"]),
                invoice_id=UUID(row["invoice_id"]),
                product_id=UUID(row["product_id"]) if row.get("product_id") else None,
                description=row["description"],
                quantity=Decimal(str(row["quantity"])),
                unit_price=Decimal(str(row["unit_price"])),
                tax_rate=Decimal(str(row["tax_rate"])),
                line_total=Decimal(str(row["line_total"])),
            )
        )
    return out


def _generate_pdf(row: dict, items: list[dict]) -> bytes:
    buf = BytesIO()
    pdf = canvas.Canvas(buf, pagesize=A4)
    width, height = A4
    y = height - 50

    # Header
    pdf.setFillColorRGB(0.482, 0.227, 0.929)  # violet-600
    pdf.rect(0, height - 80, width, 80, fill=True, stroke=False)
    pdf.setFillColorRGB(1, 1, 1)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(50, height - 40, "HYGLOW ERP")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(50, height - 60, "Tax Invoice")

    y = height - 110
    pdf.setFillColorRGB(0, 0, 0)
    pdf.setFont("Helvetica-Bold", 11)
    pdf.drawString(50, y, f"Invoice # {row['invoice_number']}")
    pdf.setFont("Helvetica", 10)
    y -= 18
    pdf.drawString(50, y, f"Date: {row['issue_date']}")
    y -= 16
    if row.get("due_date"):
        pdf.drawString(50, y, f"Due: {row['due_date']}")
        y -= 16
    pdf.drawString(50, y, f"Status: {row['status'].upper()}")
    y -= 30

    # Table header
    pdf.setFillColorRGB(0.95, 0.95, 0.97)
    pdf.rect(40, y - 6, width - 80, 22, fill=True, stroke=False)
    pdf.setFillColorRGB(0, 0, 0)
    pdf.setFont("Helvetica-Bold", 9)
    pdf.drawString(50, y + 2, "Description")
    pdf.drawRightString(width - 180, y + 2, "Qty")
    pdf.drawRightString(width - 110, y + 2, "Rate")
    pdf.drawRightString(width - 50, y + 2, "Amount")
    y -= 20

    pdf.setFont("Helvetica", 9)
    for it in items:
        desc = str(it.get("description", ""))[:55]
        pdf.drawString(50, y, desc)
        pdf.drawRightString(width - 180, y, str(it.get("quantity", "")))
        pdf.drawRightString(width - 110, y, f"₹{float(it.get('unit_price', 0)):,.2f}")
        pdf.drawRightString(width - 50, y, f"₹{float(it.get('line_total', 0)):,.2f}")
        y -= 15
        if y < 100:
            pdf.showPage()
            y = height - 60

    # Totals
    y -= 10
    pdf.line(40, y, width - 40, y)
    y -= 18
    pdf.setFont("Helvetica", 10)
    pdf.drawString(width - 200, y, "Subtotal:")
    pdf.drawRightString(width - 50, y, f"₹{float(row.get('subtotal', 0)):,.2f}")
    y -= 16
    pdf.drawString(width - 200, y, "Tax (GST):")
    pdf.drawRightString(width - 50, y, f"₹{float(row.get('tax_amount', 0)):,.2f}")
    y -= 16
    pdf.setFont("Helvetica-Bold", 11)
    pdf.drawString(width - 200, y, "Total:")
    pdf.drawRightString(width - 50, y, f"₹{float(row.get('total', 0)):,.2f}")

    # Footer
    pdf.setFont("Helvetica", 8)
    pdf.setFillColorRGB(0.5, 0.5, 0.5)
    pdf.drawCentredString(width / 2, 40, "Generated by Hyglow ERP · hyglow.app")

    pdf.showPage()
    pdf.save()
    return buf.getvalue()


@router.get("/{invoice_id}/pdf")
async def invoice_pdf(
    invoice_id: UUID,
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:read"))],
):
    settings = get_settings()
    if settings.demo_mode and demo.is_demo_ctx(ctx.user_id):
        found = next((inv for inv in demo.get_invoices() if inv["id"] == str(invoice_id)), None)
        if not found:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invoice not found")
        pdf_bytes = _generate_pdf(found, [])
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="invoice-{found["invoice_number"]}.pdf"'},
        )

    supabase = get_supabase()
    try:
        inv = (
            supabase.table("invoices")
            .select("*")
            .eq("id", str(invoice_id))
            .eq("company_id", str(ctx.company_id))
            .limit(1)
            .execute()
        )
        if not inv.data:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invoice not found")
        row = inv.data[0]
        items_res = supabase.table("invoice_items").select("*").eq("invoice_id", str(invoice_id)).execute()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, f"Database error: {e}") from e

    pdf_bytes = _generate_pdf(row, items_res.data or [])
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="invoice-{row["invoice_number"]}.pdf"'},
    )
