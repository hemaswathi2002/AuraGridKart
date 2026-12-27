CREATE TABLE users.profiles (
  user_id    uuid PRIMARY KEY,
  phone      text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users.addresses (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL,
  line1      text NOT NULL,
  line2      text NOT NULL DEFAULT '',
  city       text NOT NULL,
  state      text NOT NULL,
  pincode    text NOT NULL,
  phone      text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX addresses_user_idx ON users.addresses (user_id);
CREATE UNIQUE INDEX addresses_one_default_idx ON users.addresses (user_id) WHERE is_default;
