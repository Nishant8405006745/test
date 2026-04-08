import { useQuery } from "@tanstack/react-query";
import { Users, Activity, Shield } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

type UserRow = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role_name: string | null;
  is_active: boolean;
};

type ActivityItem = {
  id: string;
  action: string;
  resource_type: string | null;
  created_at: string;
  metadata: Record<string, unknown>;
};

const ROLE_COLORS: Record<string, string> = {
  super_admin: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  admin: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  manager: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  accountant: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  staff: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

function isForbidden(e: unknown): boolean {
  if (!e) return false;
  const m = e instanceof Error ? e.message : "";
  return (e instanceof ApiError && e.status === 403) || m.includes("Insufficient permissions");
}

function isUnauthorized(e: unknown): boolean {
  if (!e) return false;
  const m = e instanceof Error ? e.message : "";
  return (e instanceof ApiError && e.status === 401) || m.includes("Invalid or expired token");
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function AdminPage() {
  const { data: users = [], error: uErr, isError: uIsErr, isLoading: uLoading } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => apiFetch("/api/v1/admin/users") as Promise<UserRow[]>,
  });

  const { data: logs = [], error: lErr, isError: lIsErr, isLoading: lLoading } = useQuery({
    queryKey: ["admin", "activity"],
    queryFn: () => apiFetch("/api/v1/admin/activity") as Promise<ActivityItem[]>,
  });

  if ((uIsErr && isUnauthorized(uErr)) || (lIsErr && isUnauthorized(lErr))) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5 text-sm space-y-2 max-w-2xl">
        <p className="font-semibold text-destructive">Session not recognised by API</p>
        <p className="text-muted-foreground">
          Log out and sign in again. Or use the <strong>demo workspace</strong> from the login page.
          The demo token must be sent — not an old Supabase JWT.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground text-sm">Team management, roles, and audit trail</p>
      </div>

      {((uIsErr && isForbidden(uErr)) || (lIsErr && isForbidden(lErr))) && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm">
          <p className="font-semibold text-amber-900 dark:text-amber-200">Limited access</p>
          <p className="text-muted-foreground mt-1">
            This page requires <code className="bg-muted px-1 rounded text-xs">users:read</code> and{" "}
            <code className="bg-muted px-1 rounded text-xs">activity:read</code> permissions. These are granted to{" "}
            <strong>Admin</strong> and <strong>Super Admin</strong> roles.
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Team */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Team Members
              {!uIsErr && (
                <Badge variant="secondary" className="ml-auto text-xs">{users.length}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {uLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <span className="h-4 w-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin inline-block" />
              </div>
            ) : uIsErr ? (
              <div className="p-4 text-sm text-muted-foreground">
                {isForbidden(uErr) ? "You don't have permission to view team members." : (uErr as Error).message}
              </div>
            ) : users.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">No team members found.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="pr-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.user_id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-primary">
                              {(u.full_name || u.email || "?")[0].toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium">{u.full_name || "—"}</p>
                            <p className="text-xs text-muted-foreground">{u.email || u.user_id.slice(0, 12)}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${ROLE_COLORS[u.role_name ?? "staff"] ?? ROLE_COLORS.staff}`}>
                          <Shield className="h-2.5 w-2.5 mr-1" />
                          {u.role_name ?? "staff"}
                        </span>
                      </TableCell>
                      <TableCell className="pr-4">
                        <span className={`inline-flex items-center gap-1 text-xs ${u.is_active ? "text-emerald-600" : "text-muted-foreground"}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? "bg-emerald-500" : "bg-gray-400"}`} />
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted-foreground" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {lLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <span className="h-4 w-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin inline-block" />
              </div>
            ) : lIsErr ? (
              <div className="p-4 text-sm text-muted-foreground">
                {isForbidden(lErr) ? "You don't have permission to view activity logs." : (lErr as Error).message}
              </div>
            ) : logs.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">No activity yet.</div>
            ) : (
              <div className="divide-y divide-border">
                {logs.slice(0, 15).map((l) => (
                  <div key={l.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      <Activity className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono font-medium text-foreground">{l.action}</p>
                      {l.resource_type && (
                        <p className="text-xs text-muted-foreground">{l.resource_type}</p>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground shrink-0">{timeAgo(l.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
