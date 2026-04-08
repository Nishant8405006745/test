import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1 import api_router
from app.config import get_settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, lifespan=lifespan, version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(api_router, prefix=settings.api_v1_prefix)

    @app.get("/health")
    async def health():
        s = get_settings()
        def _placeholder(k: str) -> bool:
            low = k.lower().strip()
            if not low or "your-service-role" in low or low.startswith("replace-with") or low == "your-anon-key":
                return True
            if low.startswith("sb_publishable_"):
                return True
            return "." not in k

        return {
            "status": "ok",
            "service": "hyglow-api",
            "demo_mode": s.demo_mode,
            "supabase_url_set": bool(s.supabase_url),
            "service_role_key_configured": not _placeholder(s.supabase_service_role_key or ""),
            "jwt_secret_configured": not _placeholder(s.supabase_jwt_secret or ""),
        }

    @app.exception_handler(Exception)
    async def unhandled_exception(request: Request, exc: Exception):
        s = get_settings()
        if s.debug:
            detail = f"{type(exc).__name__}: {exc}\n{traceback.format_exc()}"
        else:
            detail = "Internal server error — check backend logs."
        return JSONResponse(status_code=500, content={"detail": detail})

    return app


app = create_app()
