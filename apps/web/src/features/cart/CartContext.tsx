import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../lib/api';
import type { CartItem, Product } from '../../lib/types';
import { useAuth } from '../auth/AuthContext';

const GUEST = 'ag.guestCart';
export const MAX_QTY = 10;

const readGuest = (): CartItem[] => {
  try {
    return JSON.parse(localStorage.getItem(GUEST) ?? '[]');
  } catch {
    return [];
  }
};

interface Cart {
  items: CartItem[];
  count: number;
  subtotal: number;
  savings: number;
  loading: boolean;
  error?: string;
  add(product: Product, qty?: number): Promise<boolean>;
  /** Buy Now: make sure the item is in the cart without adding it twice. */
  ensure(product: Product, qty: number): Promise<boolean>;
  setQty(productId: string, qty: number): Promise<void>;
  remove(productId: string): Promise<void>;
  reload(): Promise<void>;
}
const Ctx = createContext<Cart>(null!);
export const useCart = () => useContext(Ctx);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<CartItem[]>(() => (user ? [] : readGuest()));
  const [loading, setLoading] = useState(!!user);
  const [error, setError] = useState<string>();

  const saveGuest = (next: CartItem[]) => {
    localStorage.setItem(GUEST, JSON.stringify(next));
    setItems(next);
  };

  const reload = useCallback(async () => {
    if (!user) {
      setItems(readGuest());
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setItems((await api.get<{ items: CartItem[] }>('/cart')).items);
      setError(undefined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // On sign-in, move anything picked as a guest into the account cart, one item at a time.
  useEffect(() => {
    (async () => {
      if (user) {
        const guest = readGuest();
        localStorage.removeItem(GUEST); // cleared first so this cannot run twice
        setLoading(true);
        for (const i of guest) {
          await api.post('/cart/items', { product_id: i.product_id, qty: i.qty }).catch((e: Error) => toast.error(`${i.name}: ${e.message}`));
        }
      }
      await reload();
    })();
  }, [user, reload, toast]);

  async function change(action: () => Promise<{ items: CartItem[] }>) {
    try {
      setItems((await action()).items);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  }

  async function add(p: Product, qty = 1) {
    if (user) {
      const ok = await change(() => api.post('/cart/items', { product_id: p.id, qty }));
      if (ok) toast.success('Added to cart');
      return ok;
    }
    const guest = readGuest();
    const existing = guest.find((i) => i.product_id === p.id);
    const next = (existing?.qty ?? 0) + qty;
    if (next > Math.min(MAX_QTY, p.stock)) {
      toast.error(p.stock < MAX_QTY ? `Only ${p.stock} left in stock` : `You can buy at most ${MAX_QTY}`);
      return false;
    }
    const item: CartItem = {
      product_id: p.id, qty: next, name: p.name, slug: p.slug, brand: p.brand, image_url: p.image_url,
      price: p.price, mrp: p.mrp, stock: p.stock, delivery_days: p.delivery_days, available: true,
    };
    saveGuest(existing ? guest.map((i) => (i.product_id === p.id ? item : i)) : [...guest, item]);
    toast.success('Added to cart');
    return true;
  }

  const setQty = async (productId: string, qty: number) => {
    if (user) await change(() => api.put(`/cart/items/${productId}`, { qty }));
    else saveGuest(readGuest().map((i) => (i.product_id === productId ? { ...i, qty } : i)));
  };
  const remove = async (productId: string) => {
    if (user) await change(() => api.del(`/cart/items/${productId}`));
    else saveGuest(readGuest().filter((i) => i.product_id !== productId));
  };
  const ensure = async (p: Product, qty: number) => {
    const existing = items.find((i) => i.product_id === p.id);
    if (!existing) return add(p, qty);
    if (existing.qty < qty) await setQty(p.id, qty);
    return true;
  };

  const buyable = items.filter((i) => i.available);
  const subtotal = buyable.reduce((n, i) => n + i.price * i.qty, 0);
  const value: Cart = {
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal,
    savings: buyable.reduce((n, i) => n + i.mrp * i.qty, 0) - subtotal,
    loading,
    error,
    add,
    ensure,
    setQty,
    remove,
    reload,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
