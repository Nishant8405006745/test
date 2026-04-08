import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Plus, Download, Calendar, Hash, DollarSign } from "lucide-react";
import { apiBaseUrl, apiFetch, getAuthHeaders } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Invoice = {
  id: string;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  total: string;
  subtotal: string;
  tax_amount: string;
  currency: string;
  notes: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  draft: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  overdue: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  partial: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
};

export default function InvoicesPage() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [inv, setInv] = useState({
    invoice_number: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    issue_date: today,
    description: "Product / Service",
    qty: "1",
    unit_price: "1000",
    tax_rate: "18",
  });

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => apiFetch("/api/v1/invoices") as Promise<Invoice[]>,
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch("/api/v1/invoices", {
        method: "POST",
        body: JSON.stringify({
          invoice_number: inv.invoice_number,
          issue_date: inv.issue_date,
          status: "draft",
          items: [
            {
              description: inv.description,
              quantity: inv.qty,
              unit_price: inv.unit_price,
              tax_rate: inv.tax_rate,
            },
          ],
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Invoice created successfully");
      setInv((prev) => ({
        ...prev,
        invoice_number: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      }));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function downloadPdf(id: string, number: string) {
    try {
      const base = apiBaseUrl();
      const h = await getAuthHeaders();
      delete (h as Record<string, string>)["Content-Type"];
      const res = await fetch(`${base}/api/v1/invoices/${id}/pdf`, { headers: h });
      if (!res.ok) { toast.error("PDF download failed"); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `invoice-${number}.pdf`; a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded");
    } catch {
      toast.error("PDF download failed");
    }
  }

  const totalRevenue = invoices.reduce((s, i) => s + (i.status === "paid" ? Number(i.total) : 0), 0);
  const pendingCount = invoices.filter((i) => i.status === "sent" || i.status === "partial").length;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground text-sm">GST-compliant tax invoices with PDF export</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Revenue collected</p>
                <p className="text-xl font-bold">₹{totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total invoices</p>
                <p className="text-xl font-bold">{invoices.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pending payment</p>
                <p className="text-xl font-bold">{pendingCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create form */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New Invoice
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            onSubmit={(e) => { e.preventDefault(); createMut.mutate(); }}
          >
            <div className="space-y-2">
              <Label className="text-xs font-medium">Invoice #</Label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={inv.invoice_number}
                  onChange={(e) => setInv({ ...inv, invoice_number: e.target.value })}
                  className="pl-8"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Issue Date</Label>
              <Input
                type="date"
                value={inv.issue_date}
                onChange={(e) => setInv({ ...inv, issue_date: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Description</Label>
              <Input value={inv.description} onChange={(e) => setInv({ ...inv, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Quantity</Label>
              <Input type="number" step="0.001" min="0.001" value={inv.qty} onChange={(e) => setInv({ ...inv, qty: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Unit Price (₹)</Label>
              <Input type="number" step="0.01" min="0" value={inv.unit_price} onChange={(e) => setInv({ ...inv, unit_price: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">GST %</Label>
              <Input type="number" step="0.01" min="0" max="100" value={inv.tax_rate} onChange={(e) => setInv({ ...inv, tax_rate: e.target.value })} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-4">
              <Button type="submit" disabled={createMut.isPending} className="min-w-[120px]">
                {createMut.isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Creating…
                  </span>
                ) : "Create Invoice"}
              </Button>
              {inv.qty && inv.unit_price && (
                <p className="text-sm text-muted-foreground">
                  Total:{" "}
                  <span className="font-semibold text-foreground">
                    ₹{(Number(inv.qty) * Number(inv.unit_price) * (1 + Number(inv.tax_rate) / 100)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </span>
                  {" "}(incl. {inv.tax_rate}% GST)
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">All Invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <span className="h-5 w-5 border-2 border-primary/40 border-t-primary rounded-full animate-spin inline-block mr-2" />
              Loading invoices…
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No invoices yet. Create your first one above.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Invoice #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                  <TableHead className="text-right">GST</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="pr-4"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="pl-4 font-mono text-sm font-medium">{i.invoice_number}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{i.issue_date}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_COLORS[i.status] ?? STATUS_COLORS.draft}`}>
                        {i.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm">₹{Number(i.subtotal || 0).toLocaleString()}</TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">₹{Number(i.tax_amount || 0).toLocaleString()}</TableCell>
                    <TableCell className="text-right font-semibold">₹{Number(i.total).toLocaleString()}</TableCell>
                    <TableCell className="pr-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => downloadPdf(i.id, i.invoice_number)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
