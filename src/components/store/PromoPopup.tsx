import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProductCard } from "@/components/store/ProductCard";
import { useStoreSettings } from "@/lib/settings";
import type { Product } from "@/lib/store";

const SEEN_KEY = "floratta-promo-seen";

/** Shows the products currently on sale (available, with an old price above the current one) once per visit. */
export function PromoPopup({ products }: { products: Product[] | undefined }) {
  const { data: settings } = useStoreSettings();
  const [open, setOpen] = useState(false);
  const promos = (products ?? []).filter((p) => p.available && p.old_price && p.old_price > p.price);

  useEffect(() => {
    if (!settings?.promo_popup || !promos.length) return;
    if (sessionStorage.getItem(SEEN_KEY)) return;
    sessionStorage.setItem(SEEN_KEY, "1");
    setOpen(true);
  }, [settings?.promo_popup, promos.length]);

  if (!promos.length) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Promoções</DialogTitle>
          <DialogDescription>Aproveite as ofertas de hoje.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">{promos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </DialogContent>
    </Dialog>
  );
}
