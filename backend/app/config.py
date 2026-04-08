import hmac
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Hyglow ERP API"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    supabase_url: str
    supabase_service_role_key: str
    supabase_jwt_secret: str
    # Optional: anon or publishable key — used to call Auth /user if JWT secret verify fails
    supabase_anon_key: str = ""

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Dev-only: set DEMO_MODE=true + matching bearer token; remove before production.
    demo_mode: bool = False
    demo_bearer_token: str = "hyglow-demo-local-dev-only"
    demo_user_id: str = "00000000-0000-4000-8000-0000000000d1"
    demo_company_id: str = "00000000-0000-4000-8000-0000000000c0"

    def demo_token_matches(self, token: str) -> bool:
        if not self.demo_mode:
            return False
        a, b = token.encode(), self.demo_bearer_token.encode()
        if len(a) != len(b):
            return False
        return hmac.compare_digest(a, b)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
