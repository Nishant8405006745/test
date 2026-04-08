from functools import lru_cache

from supabase import Client, create_client

from app.config import get_settings


def _is_placeholder_or_invalid(key: str) -> bool:
    low = (key or "").strip().lower()
    if not low:
        return True
    if "your-service-role" in low or low.startswith("replace-with") or low == "your-anon-key":
        return True
    # supabase-py expects JWT-like keys (service_role / anon), not sb_publishable_ keys
    if low.startswith("sb_publishable_"):
        return True
    return "." not in key  # very loose JWT shape check


@lru_cache
def get_supabase() -> Client:
    s = get_settings()
    if _is_placeholder_or_invalid(s.supabase_service_role_key):
        raise RuntimeError(
            "Invalid SUPABASE_SERVICE_ROLE_KEY in backend/.env. "
            "Use the service_role JWT key from Supabase Project Settings -> API (starts with 'eyJ...')."
        )
    return create_client(s.supabase_url, s.supabase_service_role_key)
