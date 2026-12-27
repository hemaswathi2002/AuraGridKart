import { describe, expect, it } from 'vitest';
import { customerCanCancel, transitionError } from '../src/services/status';

describe('order status rules', () => {
  it('moves forward, including skipping steps', () => {
    expect(transitionError('placed', 'packed', 'COD', 'pending')).toBeNull();
    expect(transitionError('placed', 'delivered', 'COD', 'pending')).toBeNull();
  });
  it('never moves backwards or out of a final state', () => {
    expect(transitionError('shipped', 'packed', 'COD', 'pending')).toMatch(/back/);
    expect(transitionError('delivered', 'cancelled', 'COD', 'paid')).toMatch(/cannot be changed/);
    expect(transitionError('cancelled', 'placed', 'COD', 'pending')).toMatch(/cannot be changed/);
  });
  it('holds unpaid online orders but lets them be cancelled', () => {
    expect(transitionError('placed', 'packed', 'MOCK_UPI', 'failed')).toMatch(/not been paid/);
    expect(transitionError('placed', 'cancelled', 'MOCK_UPI', 'failed')).toBeNull();
  });
  it('lets customers cancel only before shipping', () => {
    expect(customerCanCancel('packed')).toBe(true);
    expect(customerCanCancel('shipped')).toBe(false);
  });
});
