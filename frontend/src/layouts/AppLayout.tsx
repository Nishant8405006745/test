import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  LayoutDashboard, Package, FileText, ShoppingCart, ShoppingBag, BookOpen, BarChart3,
  Shield, Moon, Sun, Menu, X, ChevronDown, Bell, MessageSquare, Radar,
  Wallet, NotebookText, ReceiptText, BriefcaseBusiness, CircleHelp, UserCircle2,
  Settings2, UserCog, Truck, RotateCcw, HandCoins, Mail, Send, LifeBuoy, CircleDashed,
  FileQuestion, BookMarked, Boxes, CalendarDays,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useCompanyStore } from "@/stores/company-store";
import { useSessionStore } from "@/stores/session-store";
import { Button } from "@/components/ui/button";
import { HyglowLogo } from "@/components/HyglowLogo";
import { cn } from "@/lib/utils";

type Company = { id: string; name: string; slug: string; plan: string };
type UserProfile = {
  user_id: string;
  email?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  department?: string | null;
  joining_date?: string | null;
  designation?: string | null;
};

const navGroups = [
  {
    heading: "Overview",
    items: [
      { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/notifications", label: "Notifications", icon: Bell, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/messages", label: "Messages", icon: MessageSquare, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/live-tracking", label: "Live Tracking", icon: Radar, iconTone: "bg-teal-100 text-teal-700" },
    ],
  },
  {
    heading: "Main Menu",
    items: [
      { to: "/app/products", label: "Products", icon: Boxes, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/inventory", label: "Inventory", icon: Package, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/po-so", label: "PO & SO", icon: BookOpen, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/invoices", label: "Invoices", icon: FileText, iconTone: "bg-teal-100 text-teal-700" },
      { to: "/app/sales", label: "Sales", icon: ShoppingCart, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/purchases", label: "Purchase", icon: ShoppingBag, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/billing", label: "Billing", icon: Wallet, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/shipping", label: "Shipping", icon: Truck, iconTone: "bg-teal-100 text-teal-700" },
      { to: "/app/returns", label: "Returns", icon: RotateCcw, iconTone: "bg-green-100 text-green-700" },
    ],
  },
  {
    heading: "Finance",
    items: [
      { to: "/app/accounting", label: "Accounting", icon: BookOpen, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/ledger", label: "Ledger", icon: NotebookText, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/payments", label: "Payments", icon: HandCoins, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/expense", label: "Expences", icon: ReceiptText, iconTone: "bg-teal-100 text-teal-700" },
      { to: "/app/reports", label: "Reports", icon: BarChart3, iconTone: "bg-emerald-100 text-emerald-700" },
    ],
  },
  {
    heading: "Marketing",
    items: [
      { to: "/app/hr", label: "HR Department", icon: BriefcaseBusiness, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/email-marketing", label: "Email Marketing", icon: Mail, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/push-notification", label: "Push Notification", icon: Send, iconTone: "bg-teal-100 text-teal-700" },
    ],
  },
  {
    heading: "Help & Support",
    items: [
      { to: "/app/help", label: "Help Centre", icon: CircleHelp, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/support", label: "Support", icon: LifeBuoy, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/faqs", label: "FAQs", icon: FileQuestion, iconTone: "bg-lime-100 text-lime-700" },
      { to: "/app/token", label: "Token", icon: CircleDashed, iconTone: "bg-teal-100 text-teal-700" },
      { to: "/app/docs", label: "Docs", icon: BookMarked, iconTone: "bg-green-100 text-green-700" },
    ],
  },
  {
    heading: "Administration",
    items: [
      { to: "/app/admin-panel", label: "Admin Panal", icon: Shield, iconTone: "bg-slate-100 text-slate-700" },
      { to: "/app/profile", label: "Profile", icon: UserCircle2, iconTone: "bg-emerald-100 text-emerald-700" },
      { to: "/app/role-permissions", label: "Role Permission", icon: UserCog, iconTone: "bg-green-100 text-green-700" },
      { to: "/app/permission-control", label: "Permission Control", icon: UserCog, iconTone: "bg-lime-100 text-lime-700" },
    ],
  },
];

const flatNav = navGroups.flatMap((g) => g.items);

export default function AppLayout() {
  const sidebarScrollRef = useRef<HTMLElement | null>(null);
  const sidebarScrollKey = "hyglow.sidebar.scrollTop";
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const companyId = useCompanyStore((s) => s.companyId);
  const setCompanyId = useCompanyStore((s) => s.setCompanyId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const {
    data: companies = [],
    isError: companiesError,
    error: companiesErr,
    refetch: refetchCompanies,
    isPending: companiesPending,
  } = useQuery({
    queryKey: ["companies", "mine"],
    queryFn: () => apiFetch("/api/v1/companies/mine") as Promise<Company[]>,
  });

  const { data: profile } = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => apiFetch("/api/v1/users/me") as Promise<UserProfile>,
  });

  useEffect(() => {
    if (companiesPending || companiesError) return;
    if (!companies.length) {
      if (location.pathname !== "/app/onboarding") navigate("/app/onboarding");
      return;
    }
    const valid = companies.some((c) => c.id === companyId);
    if (!companyId || !valid) setCompanyId(companies[0].id);
    if (location.pathname === "/app/onboarding") navigate("/app/dashboard");
  }, [companies, companyId, setCompanyId, navigate, location.pathname, companiesPending, companiesError]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  useEffect(() => {
    const el = sidebarScrollRef.current;
    if (!el) return;

    const saved = sessionStorage.getItem(sidebarScrollKey);
    if (saved) {
      const top = Number(saved);
      if (!Number.isNaN(top)) el.scrollTop = top;
    }

    const onScroll = () => sessionStorage.setItem(sidebarScrollKey, String(el.scrollTop));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const el = sidebarScrollRef.current;
    if (!el) return;
    const saved = sessionStorage.getItem(sidebarScrollKey);
    if (!saved) return;
    const top = Number(saved);
    if (!Number.isNaN(top)) el.scrollTop = top;
  }, [location.pathname]);

  const session = useSessionStore((s) => s.session);
  const userName =
    profile?.full_name ??
    session?.user?.user_metadata?.full_name ??
    session?.user?.user_metadata?.name ??
    session?.user?.email?.split("@")[0] ??
    "User";
  const userId = session?.user?.id?.slice(0, 8) ?? "N/A";
  const avatarUrl =
    profile?.avatar_url ??
    (session?.user?.user_metadata?.avatar_url as string | undefined) ??
    null;
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const currentLabel = flatNav.find((n) => location.pathname.startsWith(n.to))?.label ?? "Hyglow";
  function saveSidebarScrollPosition() {
    const el = sidebarScrollRef.current;
    if (!el) return;
    sessionStorage.setItem(sidebarScrollKey, String(el.scrollTop));
  }

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => {
    const collapsed = mobile ? false : sidebarCollapsed;
    return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border bg-card transition-all duration-300 ease-in-out",
        collapsed ? "w-20" : "w-60"
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "h-16 flex items-center border-b border-border",
          collapsed ? "justify-center px-2" : "justify-between px-3"
        )}
      >
        <NavLink to="/app/dashboard" onClick={() => setSidebarOpen(false)}>
          {collapsed ? (
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-primary/20 bg-white">
              <img src="/hyglow-logo-round.png" alt="Hyglow" className="h-full w-full object-cover" />
            </div>
          ) : (
            <HyglowLogo className="justify-start" />
          )}
        </NavLink>
        {mobile ? (
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
            title="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-all hover:text-foreground"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Menu className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav
        ref={sidebarScrollRef}
        className={cn("flex-1 overflow-y-auto py-3 space-y-4", collapsed ? "px-1.5" : "px-2.5")}
      >
        {navGroups.map((group) => (
          <div key={group.heading}>
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                {group.heading}
              </p>
            )}
            <div className="space-y-1.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  onMouseDown={saveSidebarScrollPosition}
                  onClick={() => {
                    saveSidebarScrollPosition();
                    setSidebarOpen(false);
                  }}
                  className={({ isActive }) =>
                    cn(
                      "group relative mx-1 flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300 ease-in-out",
                      collapsed ? "justify-center" : "gap-3",
                      isActive
                        ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20"
                        : "text-muted-foreground hover:bg-accent/80 hover:text-foreground"
                    )
                  }
                  title={collapsed ? label : undefined}
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-muted text-muted-foreground shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:bg-accent group-hover:text-foreground">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  </span>
                  {!collapsed && label}
                  {!collapsed && location.pathname === to && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-primary animate-pulse" aria-hidden />
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="border-t border-border p-2.5 space-y-1">
        <NavLink
          to="/app/settings"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            cn(
              "group mx-1 flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300 ease-in-out",
              collapsed ? "justify-center" : "gap-3",
              isActive
                ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20"
                : "text-muted-foreground hover:bg-accent/80 hover:text-foreground"
            )
          }
          title={collapsed ? "Settings" : undefined}
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-muted text-muted-foreground shadow-sm">
            <Settings2 className="h-4 w-4 shrink-0" aria-hidden />
          </span>
          {!collapsed && "Settings"}
        </NavLink>
      </div>
    </aside>
  );
  };

  return (
    <div className="min-h-dvh flex bg-gradient-to-br from-slate-50 via-background to-blue-50/40 dark:from-slate-950 dark:via-background dark:to-slate-900">
      {/* Desktop sidebar */}
      <div
        className={cn(
          "hidden md:flex md:shrink-0 md:flex-col transition-all duration-300 ease-in-out",
          sidebarCollapsed ? "md:w-20" : "md:w-60"
        )}
      >
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity duration-300" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-60 animate-sidebar-in">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/80 backdrop-blur-sm flex items-center gap-3 px-4">
          <button
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{currentLabel}</p>
          </div>

          <div className="hidden md:flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">{dateLabel}</span>
          </div>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:text-foreground"
            aria-label="Toggle theme"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <NavLink
            to="/app/notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:text-foreground hover:shadow-md"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
              3
            </span>
          </NavLink>

          {/* Company switcher */}
          {companies.length > 1 && (
            <div className="relative hidden sm:block">
              <select
                className="appearance-none h-9 text-xs border border-input rounded-xl bg-background px-3 py-1.5 pr-8 text-foreground max-w-[180px] truncate cursor-pointer"
                value={companyId ?? ""}
                onChange={(e) => setCompanyId(e.target.value || null)}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
            </div>
          )}

          <NavLink to="/app/profile" className="hidden sm:flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
            <span className="inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
              {avatarUrl ? (
                <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                <UserCircle2 className="h-4 w-4" />
              )}
            </span>
            <div className="leading-tight">
              <p className="max-w-[130px] truncate text-xs font-semibold text-foreground">{userName}</p>
              <p className="text-[10px] text-muted-foreground">ID: {userId}</p>
            </div>
          </NavLink>
        </header>

        {/* Error banner */}
        {companiesError && (
          <div className="mx-4 mt-4 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
            <p className="font-semibold text-destructive">Cannot connect to API</p>
            <p className="text-muted-foreground mt-1 text-xs">
              {companiesErr instanceof Error ? companiesErr.message : "Could not load companies."}
            </p>
            <p className="text-muted-foreground mt-2 text-xs">
              Make sure the backend is running on port 8000 and{" "}
              <code className="bg-muted px-1 rounded">backend/.env</code> has valid Supabase keys.
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => refetchCompanies()}>
              Retry
            </Button>
          </div>
        )}

        <main className="flex-1 w-full p-4 md:p-5 lg:p-6">
          {companiesPending && !companies.length && !companiesError && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground mb-6">
              <span className="h-4 w-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin" />
              Loading workspace…
            </div>
          )}
          <div key={location.pathname} className="page-transition">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
