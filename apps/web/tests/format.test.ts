import { describe, expect, it } from 'vitest';
import { formatPrice, orderCode, percentOff } from '../src/lib/format';

describe('price formatting', () => {
  it('shows paise as rupees with Indian grouping', () => {
    expect(formatPrice(4699000)).toBe('₹46,990');
    expect(formatPrice(49950)).toBe('₹499.50');
  });
  it('rounds the discount and never goes negative', () => {
    expect(percentOff(49900, 99900)).toBe(50);
    expect(percentOff(100, 100)).toBe(0);
  });
  it('builds a short order code', () => expect(orderCode('ab12cd34-0000')).toBe('AG-AB12CD34'));
});
