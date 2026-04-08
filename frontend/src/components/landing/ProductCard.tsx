import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { ProductItem } from "@/components/landing/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ProductCardProps = {
  item: ProductItem;
};

export function ProductCard({ item }: ProductCardProps) {
  return (
    <Card className="group overflow-hidden border-border/80 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="aspect-[4/3] overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      <CardContent className="space-y-3 p-5">
        <div className="text-xs font-medium uppercase tracking-wide text-primary">{item.category}</div>
        <h3 className="text-lg font-semibold leading-tight">{item.name}</h3>
        <p className="text-sm text-muted-foreground">{item.description}</p>
        <div className="flex items-center justify-between pt-1">
          <span className="text-sm font-semibold">{item.price}</span>
          <Button asChild size="sm" variant="outline">
            <Link to="/signup">
            View Details <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
