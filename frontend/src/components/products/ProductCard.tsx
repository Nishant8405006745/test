import { Heart, Pencil, Star, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Product } from "@/components/products/types";

type Props = {
  product: Product;
  onAddToCart: (p: Product) => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
};

export function ProductCard({ product, onAddToCart, onEdit, onDelete }: Props) {
  const discount = product.discount_percent && product.discount_percent > 0;
  const discountedPrice = discount ? product.price * (1 - product.discount_percent! / 100) : product.price;
  return (
    <Card className="group overflow-hidden border-border/70 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted/20">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <button
          type="button"
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm"
          title="Wishlist"
        >
          <Heart className="h-4 w-4" />
        </button>
        {discount && (
          <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
            {product.discount_percent}% OFF
          </span>
        )}
      </div>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{product.category}</span>
          {product.is_best_seller ? <span className="rounded-full bg-amber-500/15 px-2 py-0.5">Best Seller</span> : null}
          {product.is_new ? <span className="rounded-full bg-emerald-500/15 px-2 py-0.5">New</span> : null}
        </div>
        <h3 className="line-clamp-1 text-base font-semibold">{product.name}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <span>Wattage: {product.wattage}W</span>
          <span>Color: {product.color}</span>
          <span className={product.availability === "in_stock" ? "text-emerald-600" : "text-rose-600"}>
            {product.availability === "in_stock" ? "In Stock" : "Out of Stock"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-amber-500" />
            {product.rating ?? 4.5}
          </span>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-lg font-semibold">${discountedPrice.toFixed(2)}</p>
            {discount ? <p className="text-xs text-muted-foreground line-through">${product.price.toFixed(2)}</p> : null}
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            <Button asChild variant="outline" size="sm">
              <Link to={`/app/products/${product.id}`}>View Details</Link>
            </Button>
            <Button size="sm" onClick={() => onAddToCart(product)} disabled={product.availability !== "in_stock"}>
              Add to Cart
            </Button>
            <Button size="sm" variant="outline" onClick={() => onEdit(product)} title="Edit product">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onDelete(product)} title="Delete product">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
