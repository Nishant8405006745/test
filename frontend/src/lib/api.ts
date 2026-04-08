import { supabase } from "@/lib/supabase";
import { useCompanyStore } from "@/stores/company-store";

const base = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiBaseUrl() {
  return base;
}

/** JWT exp in ms, or null if not a JWT */
function accessTokenExpiresAtMs(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64)) as { exp?: number };
    if (typeof payload.exp !== "number") return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
}

/** Fresh access token, or null if signed out */
async function getSupabaseAccessTokenPreferFresh(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  let session = data.session;
  if (!session?.access_token) return null;
  const exp = accessTokenExpiresAtMs(session.access_token);
  if (exp != null && exp < Date.now() + 60_000) {
    const { data: ref, error } = await supabase.auth.refreshSession();
    if (!error && ref.session?.access_token) {
      session = ref.session;
    }
  }
  return session?.access_token ?? null;
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const companyId = useCompanyStore.getState().companyId;
  const h: Record<string, string> = { "Content-Type": "application/json" };

  const token = await getSupabaseAccessTokenPreferFresh();
  if (token) h["Authorization"] = `Bearer ${token}`;

  if (companyId) h["X-Company-Id"] = companyId;
  return h;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = { ...(await getAuthHeaders()), ...(init.headers as Record<string, string>) };
  let res = await fetch(`${base}${path}`, { ...init, headers });

  // One retry: refresh session if API says 401 (expired token)
  if (res.status === 401) {
    const { data } = await supabase.auth.refreshSession();
    if (data.session?.access_token) {
      const h2 = { ...headers, Authorization: `Bearer ${data.session.access_token}` };
      res = await fetch(`${base}${path}`, { ...init, headers: h2 });
    }
  }

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = (await res.json()) as { detail?: unknown };
      if (j.detail != null) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      /* ignore */
    }
    throw new ApiError(detail, res.status);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get("content-type");
  if (ct?.includes("application/json")) return res.json();
  return res;
}
