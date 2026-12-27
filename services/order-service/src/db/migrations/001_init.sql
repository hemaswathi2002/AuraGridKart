CREATE TABLE orders.orders (
  id                    uuid PRIMARY KEY,
  user_id               uuid NOT NULL,
  customer_name         text NOT NULL,
  customer_email        text NOT NULL,
  total                 int NOT NULL,
  status                text NOT NULL DEFAULT 'placed'
    CHECK (status IN ('placed','packed','shipped','out_for_delivery','delivered','cancelled')),
  payment_method        text NOT NULL CHECK (payment_method IN ('COD','MOCK_UPI','MOCK_CARD')),
  payment_status        text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','failed','refunded')),
  address_snapshot_json jsonb NOT NULL,
  expected_delivery     date NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON orders.orders (user_id, created_at DESC);

CREATE TABLE orders.order_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       uuid NOT NULL REFERENCES orders.orders(id) ON DELETE CASCADE,
  product_id     uuid NOT NULL,
  name_snapshot  text NOT NULL,
  slug_snapshot  text NOT NULL,
  image_snapshot text,
  price_snapshot int NOT NULL,
  qty            int NOT NULL
);
CREATE INDEX order_items_order_idx ON orders.order_items (order_id);

CREATE TABLE orders.order_status_history (
  id         bigserial PRIMARY KEY,
  order_id   uuid NOT NULL REFERENCES orders.orders(id) ON DELETE CASCADE,
  status     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_history_order_idx ON orders.order_status_history (order_id);
