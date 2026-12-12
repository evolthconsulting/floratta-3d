import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CartItem = { id: string; name: string; price: number; image_url: string | null; qty: number };
type CartCtx = {
  items: CartItem[];
  add: (i: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  total: number;
  count: number;
};
const Ctx = createContext<CartCtx | null>(null);
const KEY = "floratta-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);
  const save = (next: CartItem[]) => {
    setItems(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const add: CartCtx["add"] = (i, qty = 1) => {
    const ex = items.find((x) => x.id === i.id);
    save(ex ? items.map((x) => (x.id === i.id ? { ...x, qty: x.qty + qty } : x)) : [...items, { ...i, qty }]);
  };
  const setQty = (id: string, qty: number) =>
    save(qty <= 0 ? items.filter((x) => x.id !== id) : items.map((x) => (x.id === id ? { ...x, qty } : x)));
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  return (
    <Ctx.Provider value={{ items, add, setQty, clear: () => save([]), total, count }}>{children}</Ctx.Provider>
  );
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("CartProvider missing");
  return c;
};
