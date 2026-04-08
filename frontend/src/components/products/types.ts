export type ProductCategory = "LED" | "Smart" | "Tube" | "Decorative" | "Industrial";
export type ProductColor = "Warm" | "Cool" | "RGB";
export type Availability = "in_stock" | "out_of_stock";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  image_urls: string[];
  category: ProductCategory;
  wattage: number;
  color: ProductColor;
  voltage: string;
  lifespan_hours: number;
  energy_rating: string;
  availability: Availability;
  rating?: number | null;
  discount_percent?: number | null;
  is_best_seller?: boolean;
  is_new?: boolean;
  created_at: string;
};

export type ProductListResponse = {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
};

export type ProductFilters = {
  q: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  wattage: string;
  color: string;
  inStock: boolean;
  sort: "newest" | "price_asc" | "price_desc";
  page: number;
  pageSize: number;
};
