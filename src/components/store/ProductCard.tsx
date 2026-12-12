import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/lib/cart";
import { brl, type Product } from "@/lib/store";

function Price({ p }: { p: Product }) {
  const off = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={off ? "text-base font-medium text-success" : "text-base font-medium text-foreground"}>{brl(p.price)}</span>
      {off > 0 && (
        <>
          <span className="text-sm text-muted-foreground line-through">{brl(p.old_price!)}</span>
          <span className="rounded bg-success-soft px-1.5 py-0.5 text-xs font-semibold text-success">-{off}%</span>
        </>
      )}
    </div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const soldOut = !p.available;

  return (
    <>
      <button
        type="button"
        onClick={() => !soldOut && (setQty(1), setOpen(true))}
        className="relative flex h-[172px] w-full overflow-hidden rounded-lg border bg-card text-left shadow-card transition-shadow hover:shadow-md disabled:cursor-default"
        disabled={soldOut}
      >
        <div className={`flex min-w-0 flex-1 flex-col p-4 ${soldOut ? "opacity-50" : ""}`}>
          <h3 className="line-clamp-1 text-base font-semibold">{p.name}</h3>
          <p className="mt-1.5 line-clamp-3 text-sm leading-5 text-muted-foreground">{p.description}</p>
          <div className="mt-auto"><Price p={p} /></div>
        </div>
        <div className={`relative h-full w-[150px] shrink-0 ${soldOut ? "opacity-50" : ""}`}>
          {p.image_url && <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" />}
        </div>
        {soldOut && (
          <span className="absolute -right-9 top-5 w-36 rotate-45 bg-primary py-1 text-center text-xs font-medium text-primary-foreground">Esgotado</span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b px-5 py-4"><DialogTitle className="text-lg">{p.name}</DialogTitle></DialogHeader>
          {p.image_url && <img src={p.image_url} alt={p.name} className="aspect-square max-h-80 w-full bg-card object-contain" />}
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted-foreground">{p.description}</p>
            <Price p={p} />
          </div>
          <div className="flex gap-3 border-t p-4">
            <div className="flex items-center gap-3 rounded-md border px-3">
              <button aria-label="Diminuir" onClick={() => setQty(Math.max(1, qty - 1))} className="text-primary"><Minus className="h-4 w-4" /></button>
              <span className="w-5 text-center font-semibold">{qty}</span>
              <button aria-label="Aumentar" onClick={() => setQty(qty + 1)} className="text-primary"><Plus className="h-4 w-4" /></button>
            </div>
            <button
              onClick={() => {
                add({ id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url }, qty);
                setOpen(false);
                toast.success("Adicionado à sacola");
              }}
              className="flex h-12 flex-1 items-center justify-between rounded-md bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90"
            >
              <span>Adicionar</span>
              <span>{brl(Number(p.price) * qty)}</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
