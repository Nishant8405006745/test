import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Product } from "@/components/products/types";
import { apiFetch } from "@/lib/api";
import { useCompanyStore } from "@/stores/company-store";

export default function ProductDetailsPage() {
  const companyId = useCompanyStore((s) => s.companyId);
  const { id = "" } = useParams();
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["catalog-product", id],
    queryFn: () => apiFetch(`/api/v1/products/${id}`) as Promise<Product>,
    enabled: Boolean(id && companyId),
  });

  const images = useMemo(() => {
    if (!data) return [];
    const fromList = data.image_urls?.length ? data.image_urls : [data.image_url];
    return fromList.filter(Boolean).slice(0, 5);
  }, [data]);

  if (isLoading) {
    return <div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">Loading product details...</div>;
  }
  if (!data) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-sm text-muted-foreground">
        {!companyId ? "Select a company first to access product details." : "Product not found."}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Button asChild variant="outline" size="sm">
        <Link to="/app/products"><ArrowLeft className="h-4 w-4" /> Back to Products</Link>
      </Button>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="aspect-[4/3] bg-muted/20">
            <img src={images[activeImage] || data.image_url} alt={data.name} className="h-full w-full object-cover" />
          </div>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-2">
              {images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-16 overflow-hidden rounded-md border ${i === activeImage ? "border-primary" : "border-border"}`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <div>
              <h1 className="text-2xl font-semibold">{data.name}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{data.description}</p>
            </div>
            <p className="text-3xl font-bold">${Number(data.price).toFixed(2)}</p>
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-4 text-sm">
              <p><span className="text-muted-foreground">Wattage:</span> {data.wattage}W</p>
              <p><span className="text-muted-foreground">Voltage:</span> {data.voltage}</p>
              <p><span className="text-muted-foreground">Color:</span> {data.color}</p>
              <p><span className="text-muted-foreground">Lifespan:</span> {data.lifespan_hours} hrs</p>
              <p><span className="text-muted-foreground">Energy Rating:</span> {data.energy_rating}</p>
              <p className={data.availability === "in_stock" ? "text-emerald-600" : "text-rose-600"}>
                {data.availability === "in_stock" ? "In Stock" : "Out of Stock"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm text-muted-foreground">Qty</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value || 1)))}
                className="h-10 w-20 rounded-md border border-input bg-background px-2"
              />
            </div>
            <Button
              type="button"
              className="w-full"
              disabled={data.availability !== "in_stock"}
              onClick={() => toast.success(`Added ${qty} × ${data.name} to cart`)}
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
