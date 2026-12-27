import type { CartLine } from '../repositories/cart.repository';

export const MAX_QTY = 10;

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  mrp: number;
  stock: number;
  status: string;
  image_url: string | null;
  delivery_days: number;
}

/** Totals use the current price (what the order will charge), in paise. Unavailable lines are excluded. */
export function summarise(lines: CartLine[], products: (Product | null)[]) {
  const items = lines.map((line, i) => {
    const p = products[i];
    const available = !!p && p.status === 'active' && p.stock >= line.qty;
    return {
      ...line,
      name: p?.name ?? 'Unavailable product',
      slug: p?.slug ?? '',
      brand: p?.brand ?? '',
      image_url: p?.image_url ?? null,
      delivery_days: p?.delivery_days ?? 0,
      price: p?.price ?? line.price_at_add,
      mrp: p?.mrp ?? line.price_at_add,
      stock: p?.status === 'active' ? p.stock : 0,
      available,
      line_total: (p?.price ?? line.price_at_add) * line.qty,
    };
  });
  const buyable = items.filter((i) => i.available);
  const subtotal = buyable.reduce((n, i) => n + i.line_total, 0);
  const mrp_total = buyable.reduce((n, i) => n + i.mrp * i.qty, 0);
  return {
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal,
    mrp_total,
    savings: mrp_total - subtotal,
    delivery_fee: 0,
    total: subtotal,
  };
}
