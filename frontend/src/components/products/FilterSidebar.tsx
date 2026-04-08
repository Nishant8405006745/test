import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProductFilters } from "@/components/products/types";

type Props = {
  filters: ProductFilters;
  onChange: (patch: Partial<ProductFilters>) => void;
  onReset: () => void;
};

export function FilterSidebar({ filters, onChange, onReset }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="space-y-1.5">
        <Label>Search</Label>
        <Input
          placeholder="Search by product name"
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value, page: 1 })}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Category</Label>
        <select
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value, page: 1 })}
        >
          <option value="">All</option>
          <option value="LED">LED</option>
          <option value="Smart">Smart</option>
          <option value="Tube">Tube</option>
          <option value="Decorative">Decorative</option>
          <option value="Industrial">Industrial</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label>Min Price</Label>
          <Input type="number" value={filters.minPrice} onChange={(e) => onChange({ minPrice: e.target.value, page: 1 })} />
        </div>
        <div className="space-y-1.5">
          <Label>Max Price</Label>
          <Input type="number" value={filters.maxPrice} onChange={(e) => onChange({ maxPrice: e.target.value, page: 1 })} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Wattage</Label>
        <select
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={filters.wattage}
          onChange={(e) => onChange({ wattage: e.target.value, page: 1 })}
        >
          <option value="">All</option>
          <option value="5">5W</option>
          <option value="9">9W</option>
          <option value="12">12W</option>
          <option value="18">18W</option>
          <option value="24">24W</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label>Color</Label>
        <select
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={filters.color}
          onChange={(e) => onChange({ color: e.target.value, page: 1 })}
        >
          <option value="">All</option>
          <option value="Warm">Warm</option>
          <option value="Cool">Cool</option>
          <option value="RGB">RGB</option>
        </select>
      </div>

      <label className="inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={(e) => onChange({ inStock: e.target.checked, page: 1 })}
          className="h-4 w-4 rounded border-input"
        />
        In Stock only
      </label>

      <div className="space-y-1.5">
        <Label>Sort By</Label>
        <select
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value as ProductFilters["sort"], page: 1 })}
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Price Low to High</option>
          <option value="price_desc">Price High to Low</option>
        </select>
      </div>

      <Button type="button" variant="outline" className="w-full" onClick={onReset}>
        Reset Filters
      </Button>
    </div>
  );
}
