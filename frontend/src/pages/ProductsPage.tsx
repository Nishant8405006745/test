import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AddProductForm } from "@/components/products/AddProductForm";
import { FilterSidebar } from "@/components/products/FilterSidebar";
import { ProductGrid } from "@/components/products/ProductGrid";
import type { Product, ProductFilters, ProductListResponse } from "@/components/products/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { useCompanyStore } from "@/stores/company-store";

const defaultFilters: ProductFilters = {
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  wattage: "",
  color: "",
  inStock: false,
  sort: "newest",
  page: 1,
  pageSize: 12,
};

function buildQueryString(f: ProductFilters) {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.category) p.set("category", f.category);
  if (f.minPrice) p.set("min_price", f.minPrice);
  if (f.maxPrice) p.set("max_price", f.maxPrice);
  if (f.wattage) p.set("wattage", f.wattage);
  if (f.color) p.set("color", f.color);
  if (f.inStock) p.set("in_stock", "true");
  p.set("sort", f.sort);
  p.set("page", String(f.page));
  p.set("page_size", String(f.pageSize));
  return p.toString();
}

export default function ProductsPage() {
  const qc = useQueryClient();
  const companyId = useCompanyStore((s) => s.companyId);
  const [filters, setFilters] = useState<ProductFilters>(defaultFilters);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");

  const queryString = useMemo(() => buildQueryString(filters), [filters]);
  const { data, isLoading } = useQuery({
    queryKey: ["catalog-products", queryString],
    queryFn: () => apiFetch(`/api/v1/products?${queryString}`) as Promise<ProductListResponse>,
    enabled: Boolean(companyId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/products/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["catalog-products"] });
      toast.success("Product deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; patch: Record<string, unknown> }) =>
      apiFetch(`/api/v1/products/${payload.id}`, {
        method: "PUT",
        body: JSON.stringify(payload.patch),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["catalog-products"] });
      await qc.invalidateQueries({ queryKey: ["catalog-product"] });
      setEditing(null);
      toast.success("Product updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const seedMutation = useMutation({
    mutationFn: async () => {
      const seeds = [
        {
          name: "HyGlow Prime LED 9W",
          description: "Energy efficient 9W LED bulb for everyday home lighting.",
          price: 4.99,
          stock: 120,
          image_url: "https://images.unsplash.com/photo-1517999144091-3d9dca6d1e43?auto=format&fit=crop&w=900&q=80",
          image_urls: ["https://images.unsplash.com/photo-1517999144091-3d9dca6d1e43?auto=format&fit=crop&w=900&q=80"],
          category: "LED",
          wattage: 9,
          color: "Warm",
          voltage: "220-240V",
          lifespan_hours: 25000,
          energy_rating: "A+",
          availability: "in_stock",
          is_new: true,
        },
        {
          name: "HyGlow Smart RGB Plus",
          description: "WiFi smart bulb with app control, scheduling and RGB scenes.",
          price: 19.99,
          stock: 60,
          image_url: "https://images.unsplash.com/photo-1550985543-f1ea836fcadb?auto=format&fit=crop&w=900&q=80",
          image_urls: ["https://images.unsplash.com/photo-1550985543-f1ea836fcadb?auto=format&fit=crop&w=900&q=80"],
          category: "Smart",
          wattage: 12,
          color: "RGB",
          voltage: "220-240V",
          lifespan_hours: 20000,
          energy_rating: "A+",
          availability: "in_stock",
          is_best_seller: true,
        },
        {
          name: "HyGlow Tube Ultra 20W",
          description: "Bright tube light for offices, schools and commercial spaces.",
          price: 11.5,
          stock: 90,
          image_url: "https://images.unsplash.com/photo-1507477338202-487281e6c27e?auto=format&fit=crop&w=900&q=80",
          image_urls: ["https://images.unsplash.com/photo-1507477338202-487281e6c27e?auto=format&fit=crop&w=900&q=80"],
          category: "Tube",
          wattage: 20,
          color: "Cool",
          voltage: "220-240V",
          lifespan_hours: 30000,
          energy_rating: "A++",
          availability: "in_stock",
        },
      ];
      for (const s of seeds) {
        await apiFetch("/api/v1/products", { method: "POST", body: JSON.stringify(s) });
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["catalog-products"] });
      toast.success("Dummy products added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function openEdit(p: Product) {
    setEditing(p);
    setEditName(p.name);
    setEditDescription(p.description);
    setEditPrice(String(p.price));
    setEditStock(String(p.stock));
  }

  function saveEdit() {
    if (!editing) return;
    updateMutation.mutate({
      id: editing.id,
      patch: {
        ...editing,
        name: editName,
        description: editDescription,
        price: Number(editPrice),
        stock: Number(editStock),
        availability: Number(editStock) > 0 ? "in_stock" : "out_of_stock",
      },
    });
  }

  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / filters.pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">Modern ecommerce catalog with filters and detail view.</p>
        </div>
        <Button type="button" onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? "Hide Add Product" : "Add Product"}
        </Button>
        <Button type="button" variant="outline" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
          {seedMutation.isPending ? "Adding..." : "Add Dummy Products"}
        </Button>
      </div>

      {showAdd ? <AddProductForm /> : null}
      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Edit Product</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Price</Label>
                <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <Label>Stock</Label>
              <Input type="number" value={editStock} onChange={(e) => setEditStock(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button type="button" onClick={saveEdit} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {!companyId ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Select or create a company first. Product APIs require tenant context.
          </p>
        </div>
      ) : null}

      {companyId ? <div className="grid gap-4 lg:grid-cols-[280px,1fr]">
        <FilterSidebar
          filters={filters}
          onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onReset={() => setFilters(defaultFilters)}
        />
        <div className="space-y-4">
          <ProductGrid
            items={data?.items || []}
            loading={isLoading}
            onAddToCart={(p) => toast.success(`${p.name} added to cart`)}
            onEdit={openEdit}
            onDelete={(p) => deleteMutation.mutate(p.id)}
          />
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">Total: {data?.total || 0}</p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                disabled={filters.page <= 1}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">Page {filters.page} / {totalPages}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFilters((f) => ({ ...f, page: Math.min(totalPages, f.page + 1) }))}
                disabled={filters.page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div> : null}
    </div>
  );
}
