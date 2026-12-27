export const FLOW = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered'] as const;
export type Status = (typeof FLOW)[number] | 'cancelled';

export const customerCanCancel = (status: Status) => status === 'placed' || status === 'packed';

/** Returns why an admin transition is not allowed, or null when it is. Status only moves forward. */
export function transitionError(from: Status, to: Status, method: string, paymentStatus: string): string | null {
  if (from === 'delivered' || from === 'cancelled') return `A ${from} order cannot be changed`;
  if (to === 'cancelled') return null;
  if (FLOW.indexOf(to) <= FLOW.indexOf(from)) return `An order cannot move from ${from} back to ${to}`;
  if (method !== 'COD' && paymentStatus !== 'paid') return 'This order has not been paid yet';
  return null;
}
