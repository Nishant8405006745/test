"""Optional: create Supabase Storage bucket `company-files` and RLS/policies before use."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.auth.deps import require_permissions
from app.db import get_supabase
from app.models.tenant import TenantContext
from app.services.rbac import log_activity

router = APIRouter()


@router.post("/document")
async def upload_document(
    ctx: Annotated[TenantContext, Depends(require_permissions("sales:write"))],
    file: Annotated[UploadFile, File()],
):
    supabase = get_supabase()
    bucket = "company-files"
    path = f"{ctx.company_id}/{ctx.user_id}/{file.filename}"
    content = await file.read()
    try:
        supabase.storage.from_(bucket).upload(
            path,
            content,
            file_options={"content-type": file.content_type or "application/octet-stream"},
        )
    except Exception as e:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Storage upload failed (create bucket '{bucket}' in Supabase): {e}",
        ) from e
    supabase.table("file_attachments").insert(
        {
            "company_id": str(ctx.company_id),
            "bucket": bucket,
            "path": path,
            "filename": file.filename or "upload",
            "mime_type": file.content_type,
            "size_bytes": len(content),
            "uploaded_by": ctx.user_id,
        }
    ).execute()
    await log_activity(
        supabase,
        company_id=ctx.company_id,
        user_id=ctx.user_id,
        action="file.uploaded",
        metadata={"path": path},
    )
    return {"bucket": bucket, "path": path}
