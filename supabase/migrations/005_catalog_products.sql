-- Hyglow catalog products for ecommerce listing/details

CREATE TABLE IF NOT EXISTS public.catalog_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(12,2) NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    image_url TEXT NOT NULL,
    image_urls TEXT[] NOT NULL DEFAULT '{}',
    category TEXT NOT NULL CHECK (category IN ('LED','Smart','Tube','Decorative','Industrial')),
    wattage INTEGER NOT NULL CHECK (wattage > 0),
    color TEXT NOT NULL CHECK (color IN ('Warm','Cool','RGB')),
    voltage TEXT NOT NULL,
    lifespan_hours INTEGER NOT NULL CHECK (lifespan_hours > 0),
    energy_rating TEXT NOT NULL,
    availability TEXT NOT NULL DEFAULT 'in_stock' CHECK (availability IN ('in_stock','out_of_stock')),
    rating NUMERIC(2,1),
    discount_percent INTEGER,
    is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
    is_new BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catalog_products_company ON public.catalog_products(company_id);
CREATE INDEX IF NOT EXISTS idx_catalog_products_category ON public.catalog_products(category);
CREATE INDEX IF NOT EXISTS idx_catalog_products_price ON public.catalog_products(price);
CREATE INDEX IF NOT EXISTS idx_catalog_products_wattage ON public.catalog_products(wattage);
CREATE INDEX IF NOT EXISTS idx_catalog_products_color ON public.catalog_products(color);
CREATE INDEX IF NOT EXISTS idx_catalog_products_created ON public.catalog_products(created_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'tr_catalog_products_updated'
  ) THEN
    CREATE TRIGGER tr_catalog_products_updated
      BEFORE UPDATE ON public.catalog_products
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;
