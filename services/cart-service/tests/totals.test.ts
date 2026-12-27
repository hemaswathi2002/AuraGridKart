import { describe, expect, it } from 'vitest';
import { summarise } from '../src/services/totals';

const product = { id: 'a', name: 'A', slug: 'a', brand: 'B', price: 49900, mrp: 99900, stock: 5, status: 'active', image_url: null, delivery_days: 3 };

describe('cart totals', () => {
  it('computes subtotal and savings in integer paise at the current price', () => {
    const c = summarise([{ product_id: 'a', qty: 2, price_at_add: 60000 }], [product]);
    expect([c.subtotal, c.savings, c.total, c.count]).toEqual([99800, 100000, 99800, 2]);
  });
  it('excludes unavailable lines from the total', () => {
    const c = summarise(
      [{ product_id: 'a', qty: 6, price_at_add: 49900 }, { product_id: 'gone', qty: 1, price_at_add: 100 }],
      [product, null],
    );
    expect(c.items.map((i) => i.available)).toEqual([false, false]);
    expect(c.subtotal).toBe(0);
  });
});
