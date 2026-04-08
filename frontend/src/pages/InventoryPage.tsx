import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Product = {
  id: string;
  name: string;
  sku: string;
  category: string | null;
  price: string;
  stock_qty: string;
  low_stock_threshold: string;
  warehouse: string | null;
};

export default function InventoryPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    price: "0",
    cost: "0",
    stock_qty: "0",
    low_stock_threshold: "0",
    gst_rate: "0",
    warehouse: "",
  });
  const [adj, setAdj] = useState<{ productId: string; qty: string; reason: string } | null>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => apiFetch("/api/v1/inventory/products") as Promise<Product[]>,
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch("/api/v1/inventory/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          sku: form.sku,
          category: form.category || null,
          unit: "pcs",
          price: form.price,
          cost: form.cost,
          stock_qty: form.stock_qty,
          low_stock_threshold: form.low_stock_threshold,
          gst_rate: form.gst_rate,
          warehouse: form.warehouse || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product created");
      setForm({
        name: "",
        sku: "",
        category: "",
        price: "0",
        cost: "0",
        stock_qty: "0",
        low_stock_threshold: "0",
        gst_rate: "0",
        warehouse: "",
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const adjMut = useMutation({
    mutationFn: () =>
      apiFetch("/api/v1/inventory/stock-movement", {
        method: "POST",
        body: JSON.stringify({
          product_id: adj?.productId,
          change_qty: adj?.qty,
          reason: adj?.reason || "adjustment",
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Stock updated");
      setAdj(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Inventory</h1>
        <p className="text-muted-foreground text-sm">Products, stock levels, and movements</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add product</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              createMut.mutate();
            }}
          >
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>SKU</Label>
              <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Price</Label>
              <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Cost</Label>
              <Input type="number" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Initial stock</Label>
              <Input type="number" step="0.001" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Low stock alert at</Label>
              <Input
                type="number"
                step="0.001"
                value={form.low_stock_threshold}
                onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>GST %</Label>
              <Input type="number" step="0.01" value={form.gst_rate} onChange={(e) => setForm({ ...form, gst_rate: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Warehouse</Label>
              <Input value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={createMut.isPending}>
                Save product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Catalog</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          {isLoading ? (
            <p className="p-6 text-sm text-muted-foreground">Loading…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const low =
                    Number(p.low_stock_threshold) > 0 && Number(p.stock_qty) <= Number(p.low_stock_threshold);
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                      <TableCell>
                        {p.name}
                        {low && (
                          <Badge variant="warn" className="ml-2">
                            Low
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{p.stock_qty}</TableCell>
                      <TableCell className="text-right">₹{Number(p.price).toLocaleString()}</TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" type="button" onClick={() => setAdj({ productId: p.id, qty: "1", reason: "adjustment" })}>
                          Adjust stock
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {adj && (
        <div className="fixed inset-0 bg-background/80 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Stock movement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Change quantity (+ in / − out)</Label>
                <Input type="number" step="0.001" value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => adjMut.mutate()}
                  disabled={adjMut.isPending}
                >
                  Apply
                </Button>
                <Button variant="outline" type="button" onClick={() => setAdj(null)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
