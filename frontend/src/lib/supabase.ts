import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
/** Legacy JWT anon key, or new publishable key (sb_publishable_…) from Supabase API settings */
const publicKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim();

if (!url || !publicKey) {
  console.warn(
    "Set VITE_SUPABASE_URL and either VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY in .env"
  );
}

export const supabase = createClient(url || "", publicKey || "");
