import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp, TrendingDown, ShoppingBag, AlertTriangle, BarChart3, IndianRupee,
  ShoppingCart, Boxes, Package, Users, Truck, Wallet, BookOpen, Megaphone, RotateCcw,
  UserCog, Settings2, CircleHelp, FileText, Building2, Sparkles, BellRing, Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
  Area, AreaChart, Legend,
} from "recharts";

type KPI = {
  revenue: string;
  expenses: string;
  sales_count: number;
  low_stock_products: number;
};

type MonthlyPoint = { month: string; revenue: number; expenses: number };

function fmt(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toLocaleString()}`;
}

function ErrorPanel({ error }: { error: Error }) {
  const st = error instanceof ApiError ? error.status : 0;
  if (st === 401 || error.message.includes("Invalid or expired token")) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5 space-y-2">
        <p className="font-semibold text-destructive">Session not accepted by the API</p>
        <p className="text-sm text-muted-foreground">
          Your token was rejected. Try <strong>Account → Log out</strong>, then sign in again. Or use{" "}
          <strong>Enter demo workspace</strong> from the login page.
        </p>
        <p className="text-xs text-muted-foreground">
          Backend: set <code className="bg-muted px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> and{" "}
          <code className="bg-muted px-1 rounded">SUPABASE_JWT_SECRET</code> in{" "}
          <code className="bg-muted px-1 rounded">backend/.env</code>, then restart.
        </p>
      </div>
    );
  }
  if (st === 403 || error.message.includes("Insufficient permissions")) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-5 space-y-2">
        <p className="font-semibold text-amber-900 dark:text-amber-100">No access to dashboard data</p>
        <p className="text-sm text-muted-foreground">
          Your role needs <code className="bg-muted px-1 rounded text-xs">reports:read</code>. Ask a company admin
          to give you <strong>Manager</strong> or <strong>Admin</strong> role.
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
      <p className="text-sm font-semibold text-destructive">Could not load dashboard</p>
      <p className="text-sm text-muted-foreground mt-1">{error.message}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["kpis"],
    queryFn: () => apiFetch("/api/v1/dashboard/kpis") as Promise<KPI>,
  });

  const { data: monthly = [] } = useQuery({
    queryKey: ["monthly-chart"],
    queryFn: () => apiFetch("/api/v1/dashboard/monthly") as Promise<MonthlyPoint[]>,
  });

  const revenue = Number(data?.revenue ?? 0);
  const expenses = Number(data?.expenses ?? 0);
  const profit = revenue - expenses;
  const margin = revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : "0.0";

  if (error) return <div className="space-y-6"><ErrorPanel error={error as Error} /></div>;

  const kpiCards = [
    {
      label: "Revenue (30d)",
      value: fmt(revenue),
      icon: IndianRupee,
      trend: "+12.5%",
      up: true,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Expenses (30d)",
      value: fmt(expenses),
      icon: TrendingDown,
      trend: "+4.2%",
      up: false,
      color: "text-rose-600",
      bg: "bg-rose-50 dark:bg-rose-950/30",
    },
    {
      label: "Net Profit",
      value: fmt(Math.max(profit, 0)),
      icon: TrendingUp,
      trend: `${margin}% margin`,
      up: true,
      color: "text-violet-600",
      bg: "bg-violet-50 dark:bg-violet-950/30",
    },
    {
      label: "Total Sales",
      value: String(data?.sales_count ?? "—"),
      icon: ShoppingBag,
      trend: "invoices",
      up: true,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      label: "Low Stock SKUs",
      value: String(data?.low_stock_products ?? "—"),
      icon: AlertTriangle,
      trend: "need reorder",
      up: (data?.low_stock_products ?? 0) === 0,
      color: (data?.low_stock_products ?? 0) > 0 ? "text-amber-600" : "text-emerald-600",
      bg: (data?.low_stock_products ?? 0) > 0
        ? "bg-amber-50 dark:bg-amber-950/30"
        : "bg-emerald-50 dark:bg-emerald-950/30",
    },
  ];

  const topHighlights = [
    {
      title: "Low Stock Priority",
      value: `${data?.low_stock_products ?? 0} SKUs`,
      note: "Reorder now to avoid stockout",
      icon: Zap,
      color: "from-amber-400 via-orange-400 to-rose-400",
    },
    {
      title: "Revenue Momentum",
      value: fmt(revenue),
      note: "Strong movement in last 30 days",
      icon: TrendingUp,
      color: "from-emerald-400 via-teal-400 to-cyan-400",
    },
    {
      title: "Pending Attention",
      value: `${Math.max((data?.low_stock_products ?? 0) + 2, 2)} Alerts`,
      note: "Invoices, dispatch and approvals",
      icon: BellRing,
      color: "from-violet-400 via-indigo-400 to-blue-500",
    },
  ];

  const modules = [
    { label: "Dashboard", to: "/app/dashboard", icon: BarChart3, bg: "from-violet-500 to-indigo-600" },
    { label: "Orders", to: "/app/orders", icon: ShoppingCart, bg: "from-sky-500 to-blue-600" },
    { label: "Products", to: "/app/products", icon: Boxes, bg: "from-fuchsia-500 to-pink-600" },
    { label: "Inventory", to: "/app/inventory", icon: Package, bg: "from-emerald-500 to-teal-600" },
    { label: "Customers", to: "/app/customers", icon: Users, bg: "from-cyan-500 to-sky-600" },
    { label: "Vendors", to: "/app/vendors", icon: Building2, bg: "from-orange-500 to-amber-600" },
    { label: "Purchases", to: "/app/purchases", icon: ShoppingBag, bg: "from-rose-500 to-pink-600" },
    { label: "Payments", to: "/app/payments", icon: Wallet, bg: "from-lime-500 to-emerald-600" },
    { label: "Accounting", to: "/app/accounting", icon: BookOpen, bg: "from-indigo-500 to-violet-600" },
    { label: "Reports", to: "/app/reports", icon: FileText, bg: "from-blue-500 to-indigo-600" },
    { label: "Marketing", to: "/app/marketing", icon: Megaphone, bg: "from-pink-500 to-rose-600" },
    { label: "Shipping", to: "/app/shipping", icon: Truck, bg: "from-teal-500 to-cyan-600" },
    { label: "Returns", to: "/app/returns", icon: RotateCcw, bg: "from-amber-500 to-orange-600" },
    { label: "Users & Roles", to: "/app/users-roles", icon: UserCog, bg: "from-slate-500 to-gray-700" },
    { label: "Settings", to: "/app/settings", icon: Settings2, bg: "from-purple-500 to-fuchsia-600" },
    { label: "Help Center", to: "/app/help", icon: CircleHelp, bg: "from-green-500 to-emerald-600" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Business overview · Last 30 days
          </p>
        </div>
        <Badge variant="outline" className="text-xs mt-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500 mr-1.5 inline-block" />
          Live
        </Badge>
      </div>

      {/* Important highlights */}
      <div className="grid gap-4 md:grid-cols-3">
        {topHighlights.map((item) => (
          <Card
            key={item.title}
            className="relative overflow-hidden border-0 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
          >
            <div className={`absolute inset-0 bg-gradient-to-r ${item.color} opacity-95`} />
            <CardContent className="relative z-10 py-5 text-white">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs/5 uppercase tracking-widest text-white/85">{item.title}</p>
                  <p className="text-2xl font-bold mt-0.5">{item.value}</p>
                  <p className="text-xs text-white/90 mt-1">{item.note}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Colorful module launcher */}
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Quick Modules
          </CardTitle>
          <CardDescription className="text-xs">
            Jump to core sections with interactive shortcuts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {modules.map((m) => (
              <Link
                key={m.label}
                to={m.to}
                className="group relative overflow-hidden rounded-2xl border bg-card p-3.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${m.bg} text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                  <m.icon className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-foreground">{m.label}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Open module</p>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((k) => (
          <Card key={k.label} className="relative overflow-hidden">
            <CardContent className="pt-5 pb-4">
              <div className={`inline-flex h-10 w-10 rounded-xl items-center justify-center ${k.bg} mb-3`}>
                <k.icon className={`h-5 w-5 ${k.color}`} />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{k.label}</p>
              <p className="text-2xl font-bold mt-0.5">
                {isLoading ? <span className="h-7 w-20 bg-muted rounded animate-pulse inline-block" /> : k.value}
              </p>
              <p className={`text-xs mt-1 ${k.up ? "text-emerald-600" : "text-rose-500"}`}>
                {k.trend}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Area chart — 6 month trend */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              Revenue vs Expenses — 6 months
            </CardTitle>
            <CardDescription className="text-xs">Monthly trend comparison</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {monthly.length === 0 && !isLoading ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No chart data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => fmt(v)} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#7c3aed" fill="url(#revGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#e11d48" fill="url(#expGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar chart — this month breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">This Month</CardTitle>
            <CardDescription className="text-xs">Revenue vs Expenses</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: "Revenue", value: revenue },
                  { name: "Expenses", value: expenses },
                  { name: "Profit", value: Math.max(profit, 0) },
                ]}
                margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => fmt(v)} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Bar
                  dataKey="value"
                  fill="hsl(var(--primary))"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
