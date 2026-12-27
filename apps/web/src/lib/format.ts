const whole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** All money is integer paise on the wire; rupees only for display. */
export const formatPrice = (paise: number) => (paise % 100 ? exact : whole).format(paise / 100);
export const percentOff = (price: number, mrp: number) => (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

export const formatDay = (date: Date) =>
  date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const deliveryDate = (days: number) => formatDay(new Date(Date.now() + days * 86_400_000));
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const orderCode = (id: string) => `AG-${id.slice(0, 8).toUpperCase()}`;
