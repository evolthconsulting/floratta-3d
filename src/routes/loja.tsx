import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Flower2, Search, Clock, MapPin, Instagram, Phone, Truck, Store } from "lucide-react";
import { PinkBand } from "@/components/store/StoreNav";
import { StoreFooter } from "@/components/store/StoreFooter";
import { CartPanel, MobileCartBar } from "@/components/store/CartPanel";
import { ProductCard } from "@/components/store/ProductCard";
import { PromoPopup } from "@/components/store/PromoPopup";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { catalogQuery, STORE } from "@/lib/store";

export const Route = createFileRoute("/loja")({
  head: () => ({
    meta: [
      { title: "Floratta Floricultura | Flores em Cabo Frio - RJ" },
      { name: "description", content: "Buquês, orquídeas, cestas e coroas de flores com entrega em Cabo Frio - RJ." },
      { property: "og:title", content: "Floratta Floricultura | Flores em Cabo Frio" },
      { property: "og:description", content: "Buquês, orquídeas, cestas e coroas de flores com entrega em Cabo Frio." },
    ],
  }),
  component: Loja,
});

function Logo({ size = 96 }: { size?: number }) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center rounded-lg border bg-card text-primary shadow-card" style={{ width: size, height: size }}>
      <Flower2 className="h-1/2 w-1/2" strokeWidth={1.25} />
      <span className="font-script text-lg leading-none text-foreground">Floratta</span>
    </div>
  );
}

function Loja() {
  const { data } = useQuery(catalogQuery);
  const [q, setQ] = useState("");
  const [info, setInfo] = useState(false);
  const [mode, setMode] = useState<"entrega" | "retirada">("entrega");

  const sections = useMemo(() => {
    if (!data) return [];
    const term = q.trim().toLowerCase();
    return data.categories
      .map((c) => ({
        cat: c,
        items: data.products.filter(
          (p) => p.category_id === c.id && (!term || `${p.name} ${p.description}`.toLowerCase().includes(term)),
        ),
      }))
      .filter((s) => s.items.length > 0);
  }, [data, q]);

  const promos = data?.products.filter((p) => p.old_price && p.old_price > p.price) ?? [];

  return (
    <div className="flex min-h-screen flex-col">
      <PinkBand>
        <div className="mx-auto w-full max-w-[1280px] px-3 pt-3 md:pt-2">
          {/* Banner */}
          <div className="overflow-hidden rounded-lg border-4 border-card bg-card shadow-card">
            <img src="/images/banner.jpg" alt="Flores Floratta" width={1920} height={640} className="aspect-[3/1] w-full object-cover md:aspect-[4.1/1]" />
          </div>

          {/* Store header card */}
          <div className="relative mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-lg border bg-card p-4 shadow-card md:-mt-12 md:ml-10 md:mr-[352px] md:p-5">
            <Logo size={88} />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold md:text-2xl">{STORE.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="flex items-center gap-1 font-medium text-success"><Clock className="h-4 w-4" />{STORE.hours}</span>
                <span className="flex items-center gap-1 text-muted-foreground"><MapPin className="h-4 w-4" />{STORE.city}</span>
                <button onClick={() => setInfo(true)} className="font-semibold text-primary hover:underline">Mais informações</button>
              </div>
            </div>
          </div>
        </div>
      </PinkBand>

      <div className="mx-auto mt-4 grid w-full max-w-[1280px] gap-7 px-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 space-y-8">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Busque por um produto"
              className="h-12 w-full rounded-lg border bg-card pl-11 pr-3 text-sm shadow-card outline-none focus:border-primary"
            />
          </div>

          {!q && (
            <section>
              <h2 className="mb-4 text-xl font-bold">Categorias</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {data?.categories.map((c) => (
                  <a key={c.id} href={`#cat-${c.id}`} className="group overflow-hidden rounded-lg border bg-card shadow-card transition-shadow hover:shadow-md">
                    <div className="aspect-[4/3] overflow-hidden bg-card">
                      {c.image_url && <img src={c.image_url} alt={c.name} loading="lazy" className="h-full w-full object-contain p-2 transition-transform group-hover:scale-105" />}
                    </div>
                    <p className="truncate px-3 pb-3 pt-1 text-base font-semibold">{c.name}</p>
                  </a>
                ))}
              </div>
            </section>
          )}

          {!q && promos.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-bold">Promoções</h2>
              <div className="grid gap-3 md:grid-cols-2">{promos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </section>
          )}

          {sections.map(({ cat, items }) => (
            <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-4">
              <h2 className="mb-4 text-xl font-bold">{cat.name}</h2>
              <div className="grid gap-3 md:grid-cols-2">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </section>
          ))}
          {data && q && sections.length === 0 && <p className="text-muted-foreground">Nenhum produto encontrado.</p>}
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-4 space-y-3">
            <div className="rounded-lg border bg-card p-3 shadow-card">
              <p className="mb-2 px-1 text-sm font-semibold">Como você quer receber o pedido?</p>
              <div className="grid grid-cols-2 gap-2">
                {([["entrega", "Entrega", Truck], ["retirada", "Retirada", Store]] as const).map(([k, l, I]) => (
                  <button key={k} onClick={() => setMode(k)} className={`flex items-center justify-center gap-2 rounded-md border py-2 text-sm font-semibold ${mode === k ? "border-primary bg-accent text-primary" : "text-muted-foreground"}`}>
                    <I className="h-4 w-4" />{l}
                  </button>
                ))}
              </div>
            </div>
            <CartPanel />
          </div>
        </aside>
      </div>

      <StoreFooter />
      <MobileCartBar />
      <PromoPopup products={data?.products} />

      <Dialog open={info} onOpenChange={setInfo}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{STORE.name}</DialogTitle></DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3"><Logo size={64} /><p>{STORE.about}</p></div>
            <a href={`https://instagram.com/${STORE.instagram}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary"><Instagram className="h-4 w-4" />@{STORE.instagram}</a>
            <div><h3 className="font-semibold">Contato</h3><a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />{STORE.phone}</a></div>
            <div><h3 className="font-semibold">Endereço</h3><p className="mt-1 text-muted-foreground">{STORE.address}</p></div>
            <div><h3 className="font-semibold">Horário</h3><p className="mt-1 text-muted-foreground">{STORE.hours}</p></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
