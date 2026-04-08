import { isSupabaseConfigured } from "@/lib/supabase-config";

export function AuthSetupHelp() {
  const supabaseOk = isSupabaseConfigured();

  return (
    <div className="rounded-lg border border-border bg-muted/40 p-4 text-left text-sm space-y-2">
      <p className="font-semibold text-foreground">Why login / sign-up might not work</p>
      <ul className="list-disc pl-4 space-y-1.5 text-muted-foreground">
        {!supabaseOk && (
          <li>
            <strong className="text-foreground">Supabase is not configured.</strong> In{" "}
            <code className="text-xs bg-background px-1 rounded">frontend/.env</code> set your real{" "}
            <code className="text-xs">VITE_SUPABASE_URL</code> and <code className="text-xs">VITE_SUPABASE_ANON_KEY</code>{" "}
            from the Supabase dashboard (Project Settings → API). Restart{" "}
            <code className="text-xs">npm run dev</code> after saving.
          </li>
        )}
        {supabaseOk && (
          <li>
            After <strong className="text-foreground">sign up</strong>, Supabase may require{" "}
            <strong className="text-foreground">email confirmation</strong>. Check your inbox and spam, then click the link
            before signing in.
          </li>
        )}
        <li>
          The <strong className="text-foreground">API</strong> must be running (
          <code className="text-xs bg-background px-1 rounded">python -m uvicorn ...</code> on port 8000) and{" "}
          <code className="text-xs bg-background px-1 rounded">backend/.env</code> must have your Supabase service role key
          and JWT secret.
        </li>
        <li>
          Run the SQL file <code className="text-xs bg-background px-1 rounded">supabase/migrations/001_initial_schema.sql</code>{" "}
          in the Supabase SQL editor so tables (companies, roles, etc.) exist.
        </li>
      </ul>
    </div>
  );
}
