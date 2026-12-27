export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
}

export interface Product {
  id: string;
  category_id: string;
  category_slug: string;
  category_name: string;
  name: string;
  slug: string;
  description: string;
  highlights: string[];
  brand: string;
  price: number;
  mrp: number;
  stock: number;
  rating: number;
  rating_count: number;
  delivery_days: number;
  image_url: string | null;
}

export interface ProductDetail extends Product {
  images: { id: string; url: string }[];
}

export interface CartItem {
  product_id: string;
  qty: number;
  name: string;
  slug: string;
  brand: string;
  image_url: string | null;
  price: number;
  mrp: number;
  stock: number;
  delivery_days: number;
  available: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface Address {
  id: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  is_default: boolean;
}

export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentMethod = 'COD' | 'MOCK_UPI' | 'MOCK_CARD';

export interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  total: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  address: Address;
  expected_delivery: string;
  created_at: string;
  items: { product_id: string; name: string; slug: string; image_url: string | null; price: number; qty: number }[];
  history?: { status: OrderStatus; created_at: string }[];
}
