import { ProductCard } from "@/components/products/ProductCard";
import type { Product } from "@/components/products/types";

type Props = {
  items: Product[];
  loading: boolean;
  onAddToCart: (p: Product) => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
};

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-[4/3] animate-pulse bg-muted/40" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-24 animate-pulse rounded bg-muted/40" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted/40" />
        <div className="h-3 w-full animate-pulse rounded bg-muted/40" />
        <div className="h-10 w-full animate-pulse rounded bg-muted/40" />
      </div>
    </div>
  );
}

export function ProductGrid({ items, loading, onAddToCart, onEdit, onDelete }: Props) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }
  if (!items.length) {
    return <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No products found.</div>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} onAddToCart={onAddToCart} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}
