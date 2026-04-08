import {
  Construction, Download, BarChart3, ShoppingCart, BookOpen, Wallet, NotebookText,
  ReceiptText, BriefcaseBusiness, Bell, MessageSquare, Radar, CircleHelp, LifeBuoy,
  UserCircle2, Settings2, UserCog, Megaphone, Boxes, Truck, Shield,
} from "lucide-react";
import { toast } from "sonner";
import { apiBaseUrl, getAuthHeaders } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const MODULE_INFO: Record<string, { icon: typeof Construction; desc: string; features: string[] }> = {
  Sales: {
    icon: ShoppingCart,
    desc: "Sales pipeline, quotation workflow, and order conversion management.",
    features: ["Lead funnel", "Quotation builder", "Order conversion", "Sales follow-up", "Salesperson leaderboard"],
  },
  "PO & SO": {
    icon: BookOpen,
    desc: "Procurement and order operations for purchase and sales commitments.",
    features: ["Purchase orders", "Sales orders", "Approval matrix", "Vendor schedule", "Delivery alignment"],
  },
  Orders: {
    icon: ShoppingCart,
    desc: "Track order lifecycle from creation to dispatch with status visibility.",
    features: ["Order queue", "Order status flow", "Priority tagging", "Approval tracking", "Fulfillment status"],
  },
  Vendors: {
    icon: BriefcaseBusiness,
    desc: "Vendor onboarding, contracts, pricing and supply relationship records.",
    features: ["Vendor list", "Vendor profile", "Contract details", "Rate cards", "Vendor performance"],
  },
  Purchases: {
    icon: ShoppingCart,
    desc: "Procurement operations and purchase cycle tracking.",
    features: ["Purchase requests", "PO approval", "Goods receiving", "Invoice matching", "Purchase analytics"],
  },
  Payments: {
    icon: Wallet,
    desc: "Collections and payouts management with clear payment traceability.",
    features: ["Incoming payments", "Vendor payouts", "Payment methods", "Pending settlements", "Payment reports"],
  },
  Accounting: {
    icon: BookOpen,
    desc: "Central finance controls for books, statements, and reconciliation.",
    features: ["Chart of accounts", "Journal entries", "Bank reconciliation", "Balance sheet", "P&L statement"],
  },
  Marketing: {
    icon: Megaphone,
    desc: "Campaign planning and marketing performance tracking across channels.",
    features: ["Campaign planner", "Lead source tracking", "Offer campaigns", "Conversion metrics", "ROI insights"],
  },
  Shipping: {
    icon: Truck,
    desc: "Shipment planning and carrier-level dispatch workflows.",
    features: ["Shipment booking", "Carrier assignment", "Dispatch labels", "Transit milestones", "Delivery confirmation"],
  },
  Returns: {
    icon: ReceiptText,
    desc: "Return merchandise handling and reverse logistics management.",
    features: ["Return requests", "Return approval", "Refund workflow", "Return stock update", "Reason analytics"],
  },
  "Users & Roles": {
    icon: UserCog,
    desc: "User administration and access rights configuration.",
    features: ["User directory", "Role assignment", "Permission matrix", "Access review", "Security audit logs"],
  },
  Account: {
    icon: Wallet,
    desc: "Company accounts for receivables, payables, and account-level balances.",
    features: ["Payables", "Receivables", "Cash account", "Account statements", "Settlement tracking"],
  },
  Ledger: {
    icon: NotebookText,
    desc: "Core ledger management to keep financial entries structured and auditable.",
    features: ["General ledger", "Journal posting", "Trial balance", "Account reconciliation", "Audit trail"],
  },
  Expense: {
    icon: ReceiptText,
    desc: "Track operational and administrative expenses with approval and categorization.",
    features: ["Expense categories", "Expense claims", "Approval flow", "Tax tagging", "Monthly summaries"],
  },
  Report: {
    icon: BarChart3,
    desc: "Business reporting across sales, stock, operations, and finance.",
    features: ["Sales summary", "Inventory valuation", "Tax reports", "P&L statement", "CSV / PDF export"],
  },
  HR: {
    icon: BriefcaseBusiness,
    desc: "Team, attendance, and role management for internal operations.",
    features: ["Employee records", "Attendance logs", "Leave workflow", "Department mapping", "Payroll references"],
  },
  Notifications: {
    icon: Bell,
    desc: "System alerts for approvals, pending tasks, and critical exceptions.",
    features: ["Priority alerts", "Approval reminders", "Threshold warnings", "Delivery notifications", "Read status"],
  },
  Messages: {
    icon: MessageSquare,
    desc: "Team and branch communication with business context and history.",
    features: ["Internal chat", "Task mentions", "Thread history", "Message pinning", "Branch channels"],
  },
  "Live Tracking": {
    icon: Radar,
    desc: "Real-time movement and order-progress visibility across operations.",
    features: ["Vehicle location", "Shipment milestones", "Delivery ETA", "Dispatch board", "Activity stream"],
  },
  Product: {
    icon: Boxes,
    desc: "Product master and catalog control for electric and lighting inventory.",
    features: ["SKU management", "Product variants", "Unit mapping", "Brand mapping", "Status controls"],
  },
  "Transport / Logistics": {
    icon: Truck,
    desc: "Transport planning, dispatch assignment, and delivery execution monitoring.",
    features: ["Route planning", "Load planning", "Dispatch scheduler", "Driver assignment", "Delivery logs"],
  },
  "Help / Instruction": {
    icon: CircleHelp,
    desc: "Guides and SOPs to help teams operate modules correctly.",
    features: ["User guide", "SOP library", "Video instructions", "Onboarding checklist", "FAQ"],
  },
  "Help Center": {
    icon: CircleHelp,
    desc: "Unified support docs, quick guides, and frequently asked workflows.",
    features: ["Guided tours", "Knowledge base", "Video explainers", "Common issue fixes", "Contact support"],
  },
  "Help Centre": {
    icon: CircleHelp,
    desc: "Unified support docs, quick guides, and frequently asked workflows.",
    features: ["Guided tours", "Knowledge base", "Video explainers", "Common issue fixes", "Contact support"],
  },
  "Email Marketing": {
    icon: Megaphone,
    desc: "Create and monitor email campaigns for customer engagement.",
    features: ["Campaign builder", "Audience segmentation", "Template library", "Open-rate tracking", "Email automation"],
  },
  "Push Notification": {
    icon: Bell,
    desc: "Broadcast push alerts for order, payment and workflow updates.",
    features: ["Audience targeting", "Scheduled push", "Delivery status", "Action links", "Engagement analytics"],
  },
  FAQs: {
    icon: CircleHelp,
    desc: "Frequently asked operational questions and quick answers.",
    features: ["Popular questions", "Category filters", "Quick answers", "Usage tips", "Troubleshooting notes"],
  },
  Token: {
    icon: UserCog,
    desc: "Token management controls for API and service integrations.",
    features: ["Active tokens", "Token expiry", "Access scope", "Regenerate tokens", "Token audit logs"],
  },
  Docs: {
    icon: BookOpen,
    desc: "Internal documentation portal for operations and development references.",
    features: ["Module docs", "API docs", "Policy docs", "Release notes", "Searchable handbook"],
  },
  "Role Permission": {
    icon: UserCog,
    desc: "Assign rights at role level for controlled access to business modules.",
    features: ["Role matrix", "Read/write controls", "Department scopes", "Approval rights", "Permission history"],
  },
  "Permission Control": {
    icon: Shield,
    desc: "Fine-grained permission governance for sensitive workflows and actions.",
    features: ["Policy controls", "Privilege review", "Exception approvals", "Risk flags", "Compliance logs"],
  },
  "Admin Panal": {
    icon: Shield,
    desc: "Administrative controls for core system setup and supervision.",
    features: ["System overview", "Policy controls", "Global switches", "Audit summary", "Operational diagnostics"],
  },
  Support: {
    icon: LifeBuoy,
    desc: "Track incidents, support requests, and resolution progress.",
    features: ["Ticket dashboard", "Escalation matrix", "SLA monitoring", "Issue history", "Resolution notes"],
  },
  Profile: {
    icon: UserCircle2,
    desc: "Personal account preferences and user identity settings.",
    features: ["Profile details", "Contact info", "Login activity", "Security controls", "Personal preferences"],
  },
  Settings: {
    icon: Settings2,
    desc: "System-level settings for company behavior and platform preferences.",
    features: ["Organization settings", "Branch preferences", "Tax defaults", "Notification rules", "Backup options"],
  },
  "Role Based Permission": {
    icon: UserCog,
    desc: "Control module access and operation rights by role and hierarchy.",
    features: ["Role templates", "Access matrix", "Permission overrides", "Approval restrictions", "Role audit logs"],
  },
  "Promotion Control": {
    icon: Megaphone,
    desc: "Campaign and promotional rule controls for pricing and sales incentives.",
    features: ["Campaign setup", "Discount rules", "Validity windows", "Target audience", "Campaign performance"],
  },
  "Admin Control Panel": {
    icon: Shield,
    desc: "Central admin controls for governance, integrations, and platform health.",
    features: ["Global policies", "Integration controls", "Data access logs", "Module toggles", "System diagnostics"],
  },
};

export default function PlaceholderPage({ title }: { title: string }) {
  const info = MODULE_INFO[title];

  async function downloadInventoryCsv() {
    try {
      const base = apiBaseUrl();
      const h = await getAuthHeaders();
      delete (h as Record<string, string>)["Content-Type"];
      const res = await fetch(`${base}/api/v1/reports/inventory.csv`, { headers: h });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "hyglow-inventory.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Download started");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  const Icon = info?.icon ?? Construction;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <Badge variant="outline" className="text-xs">Coming soon</Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">
            {info?.desc ?? "This module is being built."}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {(info?.features ?? []).map((f) => (
          <div key={f} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="h-8 w-8 rounded-lg bg-primary/5 flex items-center justify-center shrink-0">
              <span className="text-primary text-sm font-bold">✓</span>
            </div>
            <p className="text-sm font-medium">{f}</p>
          </div>
        ))}
      </div>

      {title === "Report" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Available now</CardTitle>
            <CardDescription>Export existing data while the full module is built.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={downloadInventoryCsv} className="gap-2">
              <Download className="h-4 w-4" />
              Inventory CSV
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-dashed">
        <CardContent className="pt-6 pb-5 flex items-start gap-4">
          <Construction className="h-8 w-8 text-muted-foreground/50 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium">Module under development</p>
            <p className="text-xs text-muted-foreground mt-1">
              This module is scaffolded and ready to be extended. The backend APIs, database schema, and
              frontend components are all structured for you. Check{" "}
              <code className="bg-muted px-1 rounded text-[10px]">README.md</code> for the full architecture.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
