from typing import Any, Optional

import httpx
import jwt
from fastapi import HTTPException, status
from jwt import PyJWTError

from app.config import Settings, get_settings


def _decode_local_hs256(token: str, secret: str, *, verify_aud: bool) -> dict[str, Any]:
    if verify_aud:
        return jwt.decode(
            token,
            secret,
            algorithms=["HS256"],
            audience="authenticated",
        )
    return jwt.decode(
        token,
        secret,
        algorithms=["HS256"],
        options={"verify_aud": False},
    )


def _placeholder_api_key(k: str) -> bool:
    low = k.lower().strip()
    return (
        not low
        or "your-service-role" in low
        or low == "your-anon-key"
        or low.startswith("replace-with")
    )


def _api_keys_for_auth_user_lookup(settings: Settings) -> list[str]:
    keys: list[str] = []
    sr = (settings.supabase_service_role_key or "").strip()
    if not _placeholder_api_key(sr):
        keys.append(sr)
    anon = (settings.supabase_anon_key or "").strip()
    if not _placeholder_api_key(anon) and anon not in keys:
        keys.append(anon)
    return keys


def _user_id_via_supabase_auth_api(token: str, settings: Settings) -> Optional[str]:
    """Validate access_token with Supabase GoTrue /auth/v1/user (apikey = service_role or anon)."""
    url = settings.supabase_url.rstrip("/") + "/auth/v1/user"
    for key in _api_keys_for_auth_user_lookup(settings):
        try:
            with httpx.Client(timeout=12.0) as client:
                r = client.get(
                    url,
                    headers={
                        "Authorization": f"Bearer {token}",
                        "apikey": key,
                    },
                )
            if r.status_code == 200:
                data = r.json()
                uid = data.get("id")
                return str(uid) if uid else None
        except (httpx.HTTPError, ValueError, TypeError):
            continue
    return None


def get_user_id_from_supabase_access_token(token: str) -> str:
    """
    Resolve Supabase Auth user id from the browser access_token.
    Tries local JWT verify (needs SUPABASE_JWT_SECRET), then Supabase Auth /user (needs service_role).
    """
    settings = get_settings()
    secret = (settings.supabase_jwt_secret or "").strip()

    if secret and not secret.lower().startswith("replace-with"):
        for verify_aud in (True, False):
            try:
                payload = _decode_local_hs256(token, secret, verify_aud=verify_aud)
                sub = payload.get("sub")
                if sub:
                    return str(sub)
            except PyJWTError:
                continue

    uid = _user_id_via_supabase_auth_api(token, settings)
    if uid:
        return uid

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=(
            "Invalid or expired token. In backend/.env set: (1) SUPABASE_JWT_SECRET = JWT Secret, "
            "(2) SUPABASE_SERVICE_ROLE_KEY = service_role key, (3) optional SUPABASE_ANON_KEY = anon or "
            "publishable key — all from Supabase → Project Settings → API. Restart the API. "
            "In the app: try Log out then sign in again, or use Developer demo if configured."
        ),
    )


def decode_supabase_jwt(token: str) -> dict[str, Any]:
    """Decode JWT payload after signature check (strict audience). Prefer get_user_id_from_supabase_access_token for auth."""
    settings = get_settings()
    secret = (settings.supabase_jwt_secret or "").strip()
    try:
        return _decode_local_hs256(token, secret, verify_aud=True)
    except PyJWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from e


def user_id_from_payload(payload: dict[str, Any]) -> str:
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token subject")
    return str(sub)


def optional_email(payload: dict[str, Any]) -> Optional[str]:
    return payload.get("email")
