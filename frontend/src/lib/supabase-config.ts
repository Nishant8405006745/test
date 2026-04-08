function looksLikeSupabasePublicKey(key: string): boolean {
  if (key === "your-anon-key") return false;
  if (key.startsWith("sb_publishable_") && key.length > 24) return true;
  if (key.startsWith("eyJ") && key.length > 80) return true;
  return false;
}

/** True when .env has real-looking Supabase values (not template placeholders). */
export function isSupabaseConfigured(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  const key = (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  if (!url || !key) return false;
  if (url.includes("YOUR_PROJECT") || url.includes("example.supabase")) return false;
  return looksLikeSupabasePublicKey(key);
}
