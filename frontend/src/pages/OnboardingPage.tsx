import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useCompanyStore } from "@/stores/company-store";
import { isSupabaseConfigured } from "@/lib/supabase-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type Company = { id: string; name: string; slug: string; plan: string };

export default function OnboardingPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const setCompanyId = useCompanyStore((s) => s.setCompanyId);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(false);

  const { isError, error, refetch } = useQuery({
    queryKey: ["companies", "mine"],
    queryFn: () => apiFetch("/api/v1/companies/mine") as Promise<Company[]>,
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      toast.error("Configure Supabase in frontend/.env before creating a company.");
      return;
    }
    setLoading(true);
    try {
      const co = await apiFetch("/api/v1/companies", {
        method: "POST",
        body: JSON.stringify({
          name,
          slug: slug || slugify(name),
          plan: "free",
        }),
      });
      await qc.invalidateQueries({ queryKey: ["companies", "mine"] });
      setCompanyId((co as { id: string }).id);
      toast.success("Company created");
      nav("/app/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-display">Create your company</CardTitle>
          <CardDescription className="text-pretty">
            Create your first company. This will link your account as admin and open your dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cname">Company name</Label>
              <Input
                id="cname"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) setSlug(slugify(e.target.value));
                }}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">URL slug</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating…" : "Create company & continue"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isError && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Could not talk to the API</CardTitle>
            <CardDescription>
              {error instanceof Error ? error.message : "Request failed"}. Common fixes:
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <ul className="list-disc pl-4 space-y-1">
              <li>Start the backend: <code className="text-xs bg-muted px-1 rounded">python -m uvicorn app.main:app --reload --port 8000</code></li>
              <li>Run <code className="text-xs">001_initial_schema.sql</code> in Supabase</li>
              <li>Correct <code className="text-xs">SUPABASE_*</code> keys in <code className="text-xs">backend/.env</code></li>
            </ul>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
