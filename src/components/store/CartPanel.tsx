import { Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Ticket, ChevronRight } from "lucide-react";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/store";

export function CartPanel() {
  const { items, setQty, total } = useCart();
  return (
    <div className="rounded-lg border bg-card shadow-card">
      <div className="flex items-center gap-2 border-b px-4 py-3.5">
        <ShoppingBag className="h-5 w-5 text-primary" strokeWidth={1.75} />
        <h2 className="text-base font-semibold">Sua sacola</h2>
      </div>
      {items.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-muted-foreground">Sua sacola está vazia</div>
      ) : (
        <ul className="max-h-80 divide-y overflow-auto">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{i.name}</p>
                <p className="text-sm text-muted-foreground">{brl(i.price * i.qty)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 rounded-md border px-1.5 py-1">
                <button aria-label="Diminuir" onClick={() => setQty(i.id, i.qty - 1)} className="text-primary"><Minus className="h-4 w-4" /></button>
                <span className="w-5 text-center text-sm font-semibold">{i.qty}</span>
                <button aria-label="Aumentar" onClick={() => setQty(i.id, i.qty + 1)} className="text-primary"><Plus className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-3 border-t px-4 py-3">
        <Ticket className="h-6 w-6 shrink-0 text-muted-foreground" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Tem um cupom?</p>
          <p className="text-xs text-muted-foreground">Informe o código ao finalizar</p>
        </div>
        <ChevronRight className="h-4 w-4 text-primary" />
      </div>
      <div className="border-t p-3">
        {items.length > 0 && (
          <div className="mb-3 space-y-1 px-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-semibold">{brl(total)}</span>
            </div>
            <p className="text-xs text-muted-foreground">Frete calculado pelo CEP ao finalizar</p>
          </div>
        )}
        {items.length === 0 ? (
          <div className="flex h-12 items-center justify-center rounded-md bg-primary-soft text-base font-semibold text-primary-foreground">Sacola vazia</div>
        ) : (
          <Link to="/checkout" className="flex h-12 items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            Finalizar pedido
          </Link>
        )}
      </div>
    </div>
  );
}

export function MobileCartBar() {
  const { count, total } = useCart();
  if (!count) return null;
  return (
    <Link to="/checkout" className="fixed inset-x-3 bottom-[68px] z-40 flex h-12 items-center justify-between rounded-md bg-primary px-4 font-semibold text-primary-foreground shadow-lg lg:hidden">
      <span className="flex items-center gap-2"><ShoppingBag className="h-5 w-5" /> {count}</span>
      <span>Ver sacola</span>
      <span>{brl(total)}</span>
    </Link>
  );
}
