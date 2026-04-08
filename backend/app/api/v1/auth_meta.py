from typing import Annotated

from fastapi import APIRouter, Depends

from app.auth.deps import current_user_id

router = APIRouter()


@router.get("/me")
async def me(user_id: Annotated[str, Depends(current_user_id)]):
    return {"user_id": user_id}
