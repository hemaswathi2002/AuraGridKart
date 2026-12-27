CREATE TABLE catalog.categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  slug       text NOT NULL UNIQUE,
  image_url  text,
  parent_id  uuid REFERENCES catalog.categories(id),
  sort_order int NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Prices are integer paise. There is deliberately no seller_id: adding it is the v2 migration lesson.
CREATE TABLE catalog.products (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id   uuid NOT NULL REFERENCES catalog.categories(id),
  name          text NOT NULL,
  slug          text NOT NULL UNIQUE,
  description   text NOT NULL DEFAULT '',
  highlights    text[] NOT NULL DEFAULT '{}',
  brand         text NOT NULL,
  price         int NOT NULL CHECK (price > 0),
  mrp           int NOT NULL CHECK (mrp >= price),
  stock         int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  rating        numeric(2,1) NOT NULL DEFAULT 0,
  rating_count  int NOT NULL DEFAULT 0,
  delivery_days int NOT NULL DEFAULT 4 CHECK (delivery_days BETWEEN 1 AND 30),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_idx ON catalog.products (category_id);

CREATE TABLE catalog.product_images (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES catalog.products(id) ON DELETE CASCADE,
  url        text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);
CREATE INDEX product_images_product_idx ON catalog.product_images (product_id, sort_order);

CREATE TABLE catalog.product_variants (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES catalog.products(id) ON DELETE CASCADE,
  size        text,
  color       text,
  price_delta int NOT NULL DEFAULT 0,
  stock       int NOT NULL DEFAULT 0
);

-- One row per order makes reserve/release idempotent.
CREATE TABLE catalog.stock_reservations (
  order_id   uuid PRIMARY KEY,
  items      jsonb NOT NULL DEFAULT '[]',
  released   boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
