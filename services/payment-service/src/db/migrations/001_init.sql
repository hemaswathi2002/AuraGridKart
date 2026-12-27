CREATE TABLE payments.payments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   uuid NOT NULL,
  user_id    uuid NOT NULL,
  method     text NOT NULL CHECK (method IN ('MOCK_UPI','MOCK_CARD')),
  amount     int NOT NULL,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_order_idx ON payments.payments (order_id);
