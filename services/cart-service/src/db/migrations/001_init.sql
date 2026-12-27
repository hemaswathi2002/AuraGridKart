CREATE TABLE cart.carts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cart.cart_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id      uuid NOT NULL REFERENCES cart.carts(id) ON DELETE CASCADE,
  product_id   uuid NOT NULL,
  qty          int NOT NULL CHECK (qty BETWEEN 1 AND 10),
  price_at_add int NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);
