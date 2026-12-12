import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { brl, catalogQuery } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { EnvoiHeader, useEnvoiTheme } from "@/components/store/PageShell";
import { CHAPTERS } from "./Envoi";
import { Cut, FALLBACK, Scene, type Item } from "./ProductsScene";
import "./envoi.css";
import "./produtos.css";
import "./filtros.css";

const SLUGS = ["buque", "cartao", "cesta", "orquidea", "coroa"];
const THEME_OF: Record<string, number> = { buque: 0, cartao: 1, cesta: 2, orquidea: 3, coroa: 4 };

/** Cor deduzida do nome/descrição (o cadastro não tem campo de cor). */
const COLORS: { k: string; label: string; hex: string; re: RegExp }[] = [
  { k: "vermelho", label: "Vermelho", hex: "#b3162a", re: /vermelh|escarlate|rubi/i },
  { k: "rosa", label: "Rosa", hex: "#e58fae", re: /\bros[ae]\b|rosé|rosa[s]?\b|pink/i },
  { k: "branco", label: "Branco", hex: "#f5f1ea", re: /branc|neve|p[eé]rola/i },
  { k: "amarelo", label: "Amarelo", hex: "#f2c640", re: /amarel|girass|dourad/i },
  { k: "laranja", label: "Laranja", hex: "#ef8a2c", re: /laranj/i },
  { k: "azul", label: "Azul", hex: "#4a6fd6", re: /azul|hort[eê]nsia/i },
  { k: "lilas", label: "Lilás", hex: "#a68ae0", re: /lil[aá]s|roxo|violeta|lavanda/i },
  { k: "verde", label: "Verde", hex: "#5d8a62", re: /verde|folhagem|samambaia/i },
  { k: "colorido", label: "Colorido", hex: "conic-gradient(#e0405a,#f2c640,#5d8a62,#4a6fd6,#e0405a)", re: /colorid|sortid|variad|mix|mist[ao]/i },
];
const colorsOf = (it: Item) => COLORS.filter((c) => c.re.test(`${it.name} ${it.desc}`)).map((c) => c.k);

type Sort = "rel" | "vendidos" | "menor" | "maior" | "nome";
type F = { cat: string; sort: Sort; min: string; max: string; colors: string[]; onlyAvail: boolean; q: string };
const F0: F = { cat: "all", sort: "rel", min: "", max: "", colors: [], onlyAvail: false, q: "" };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function ProductsScene({ jump }: { jump?: string | undefined }) {
  const t = useT();
  const { data } = useQuery(catalogQuery);
  const sales = useQuery({
    queryKey: ["best-sellers"],
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as unknown as (n: string) => Promise<{ data: { product_id: string; qty: number }[] | null; error: unknown }>)("best_sellers");
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.product_id, Number(r.qty)]));
    },
  });
  const [f, setF] = useState<F>(F0);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"cena" | "grade">("cena");
  const [barOff, setBarOff] = useState(false);

  const all: Item[] = useMemo(() => {
    if (!data?.products?.length) return FALLBACK;
    const cats = [...data.categories].sort((a, b) => a.position - b.position);
    const out: Item[] = [];
    cats.forEach((c, ci) => {
      const slug = SLUGS.find((s) => c.image_url?.includes(s));
      const theme = slug ? THEME_OF[slug]! : ci % 6;
      data.products.filter((p) => p.category_id === c.id).forEach((p, pi) => {
        if (!p.image_url && !slug) return;
        out.push({ id: p.id, name: p.name, desc: p.description, price: Number(p.price), old: p.old_price, image: p.image_url ?? `/images/cut-${slug}.png`, cat: c.name, catId: c.id, theme: slug ? theme : (theme + pi) % 6, available: p.available });
      });
    });
    return out.length ? out : FALLBACK;
  }, [data]);

  const demo = all === FALLBACK;
  const cats = useMemo(() => { const m = new Map<string, string>(); all.forEach((i) => m.set(i.catId, i.cat)); return [...m.entries()]; }, [all]);
  const minN = f.min === "" ? null : Number(f.min), maxN = f.max === "" ? null : Number(f.max);

  const passes = (it: Item, skipCat = false) =>
    (skipCat || f.cat === "all" || it.catId === f.cat) &&
    (minN === null || it.price >= minN) && (maxN === null || it.price <= maxN) &&
    (!f.colors.length || colorsOf(it).some((c) => f.colors.includes(c))) &&
    (!f.onlyAvail || it.available) &&
    (!f.q || norm(`${it.name} ${it.desc} ${it.cat}`).includes(norm(f.q)));

  const items = useMemo(() => {
    const l = all.filter((i) => passes(i));
    const s = sales.data ?? {};
    const idx = new Map(all.map((i, n) => [i.id, n]));
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      rel: (a, b) => idx.get(a.id)! - idx.get(b.id)!,
      vendidos: (a, b) => (s[b.id] ?? 0) - (s[a.id] ?? 0) || idx.get(a.id)! - idx.get(b.id)!,
      menor: (a, b) => a.price - b.price,
      maior: (a, b) => b.price - a.price,
      nome: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
    };
    return l.sort(by[f.sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, f, sales.data]);

  const colorFacets = COLORS.map((c) => ({ ...c, n: all.filter((i) => colorsOf(i).includes(c.k)).length })).filter((c) => c.n > 0);
  const active = (f.sort !== "rel" ? 1 : 0) + (f.min !== "" || f.max !== "" ? 1 : 0) + f.colors.length + (f.onlyAvail ? 1 : 0) + (f.q ? 1 : 0);
  const prices = all.map((i) => i.price);
  const set = (p: Partial<F>) => { setF((x) => ({ ...x, ...p })); window.scrollTo(0, 0); };

  // a barra some quando a cena animada termina (perguntas frequentes e rodapé)
  useEffect(() => {
    if (view !== "cena") { setBarOff(false); return; }
    const f = () => { const tr = document.querySelector(".ev-track"); setBarOff(!!tr && tr.getBoundingClientRect().bottom < 140); };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [view, items.length]);
  useEffect(() => { document.documentElement.style.overflow = open ? "hidden" : ""; return () => { document.documentElement.style.overflow = ""; }; }, [open]);
  // #cat-<id> vindo da home seleciona a categoria
  useEffect(() => { if (jump?.startsWith("cat-")) { const id = jump.slice(4); if (cats.some(([c]) => c === id)) setF((x) => ({ ...x, cat: id })); } }, [jump, cats.length]); // eslint-disable-line

  return (
    <>
      <div className={`ef-bar${barOff ? " off" : ""}`} role="toolbar" aria-label={t("Categorias e filtros")}>
        <div className="ef-chips">
          <button className={f.cat === "all" ? "on" : ""} onClick={() => set({ cat: "all" })}>{t("Todos")}</button>
          {cats.map(([id, name]) => (
            <button key={id} className={f.cat === id ? "on" : ""} onClick={() => set({ cat: id })}>{t(name)}</button>
          ))}
        </div>
        <div className="ef-act">
          <button className="ef-view" onClick={() => { setView(view === "cena" ? "grade" : "cena"); window.scrollTo(0, 0); }} title={t("Alternar vista")}>{view === "cena" ? `▦ ${t("Grade")}` : `✿ ${t("Vitrine")}`}</button>
          <button className="ef-open" onClick={() => setOpen(true)}>{t("Filtrar e ordenar")}{active > 0 && <b>{active}</b>}</button>
        </div>
      </div>

      {open && (
        <div className="ef-ov" onClick={() => setOpen(false)}>
          <aside className="ef-panel" role="dialog" aria-label={t("Filtrar e ordenar")} onClick={(e) => e.stopPropagation()}>
            <header><h3>{t("Filtrar e ordenar")}</h3><button aria-label={t("Fechar")} onClick={() => setOpen(false)}>✕</button></header>
            <div className="ef-body">
              <label className="ef-lbl">{t("Buscar")}</label>
              <input className="ef-in" placeholder={t("Nome ou descrição")} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />

              <label className="ef-lbl">{t("Ordenar por")}</label>
              <div className="ef-opts">
                {([["rel", "Relevância"], ["vendidos", "Mais vendidos"], ["menor", "Menor preço"], ["maior", "Maior preço"], ["nome", "Nome (A–Z)"]] as [Sort, string][]).map(([k, l]) => (
                  <button key={k} className={f.sort === k ? "on" : ""} onClick={() => setF({ ...f, sort: k })}>{t(l)}</button>
                ))}
              </div>
              {f.sort === "vendidos" && !sales.data && <p className="ef-note">{t("Ainda sem dados de vendas: exibindo na ordem padrão.")}</p>}

              <label className="ef-lbl">{t("Faixa de preço")} {prices.length > 0 && <span>({brl(Math.min(...prices))} – {brl(Math.max(...prices))})</span>}</label>
              <div className="ef-price">
                <input className="ef-in" inputMode="decimal" placeholder={t("Mínimo")} value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/[^\d.,]/g, "").replace(",", ".") })} />
                <span>—</span>
                <input className="ef-in" inputMode="decimal" placeholder={t("Máximo")} value={f.max} onChange={(e) => setF({ ...f, max: e.target.value.replace(/[^\d.,]/g, "").replace(",", ".") })} />
              </div>
              <div className="ef-opts">
                {([["Até R$ 100", "", "100"], ["R$ 100 a 200", "100", "200"], ["Acima de R$ 200", "200", ""]] as const).map(([l, a, b]) => (
                  <button key={l} className={f.min === a && f.max === b ? "on" : ""} onClick={() => { setF({ ...f, min: a, max: b }); }}>{t(l)}</button>
                ))}
              </div>

              <label className="ef-lbl">{t("Tipo de produto")}</label>
              <div className="ef-opts">
                <button className={f.cat === "all" ? "on" : ""} onClick={() => setF({ ...f, cat: "all" })}>{t("Todos")}</button>
                {cats.map(([id, name]) => <button key={id} className={f.cat === id ? "on" : ""} onClick={() => setF({ ...f, cat: id })}>{t(name)}</button>)}
              </div>

              {colorFacets.length > 0 && (<>
                <label className="ef-lbl">{t("Cor")} <span>({t("deduzida do nome e da descrição")})</span></label>
                <div className="ef-opts">
                  {colorFacets.map((c) => (
                    <button key={c.k} className={f.colors.includes(c.k) ? "on" : ""} onClick={() => setF({ ...f, colors: f.colors.includes(c.k) ? f.colors.filter((x) => x !== c.k) : [...f.colors, c.k] })}>
                      <i className="ef-dot" style={{ background: c.hex }} />{t(c.label)}
                    </button>
                  ))}
                </div>
              </>)}

              <label className="ef-check"><input type="checkbox" checked={f.onlyAvail} onChange={(e) => setF({ ...f, onlyAvail: e.target.checked })} /> {t("Mostrar só produtos disponíveis")}</label>
            </div>
            <footer>
              <button className="ef-clear" onClick={() => { setF({ ...F0, cat: f.cat }); }}>{t("Limpar")}</button>
              <button className="ef-apply" onClick={() => { setOpen(false); window.scrollTo(0, 0); }}>{t(items.length === 1 ? "Ver {n} produto" : "Ver {n} produtos", { n: items.length })}</button>
            </footer>
          </aside>
        </div>
      )}

      {items.length === 0 ? (
        <Empty onClear={() => { setF(F0); }} />
      ) : view === "grade" ? (
        <Grid items={items} />
      ) : (
        <Scene items={items} />
      )}
    </>
  );
}

function Empty({ onClear }: { onClear: () => void }) {
  useEnvoiTheme();
  const t = useT();
  return (
    <div className="ea">
      <EnvoiHeader />
      <main className="ea-main ef-empty">
        <p className="ea-mono">{t("Nenhum resultado")}</p>
        <h2 className="ea-serif">{t("Nada por aqui com esses filtros.")}</h2>
        <button className="ef-apply" onClick={onClear}>{t("Limpar filtros")}</button>
      </main>
    </div>
  );
}

function Grid({ items }: { items: Item[]; demo?: boolean }) {
  useEnvoiTheme();
  const t = useT();
  const { add } = useCart();
  return (
    <div className="ea">
      <EnvoiHeader />
      <main className="ea-main ef-gridmain" style={{ maxWidth: 1280 }}>
        <div className="ef-grid">
          {items.map((it) => {
            const th = CHAPTERS[it.theme]!;
            const off = it.old && it.old > it.price ? Math.round((1 - it.price / it.old) * 100) : 0;
            return (
              <article key={it.id} className="ef-card">
                <div className="ef-img" style={{ background: th.bg }}><Cut src={it.image} alt={t(it.name)} flip={!!it.flip} /></div>
                <div className="ef-info">
                  <span className="ea-mono">{t(it.cat)}</span>
                  <h3 className="ea-serif">{t(it.name)}</h3>
                  <div className="ef-row">
                    <span className="ef-price-t">{brl(it.price)}{off > 0 && <small> −{off}%</small>}</span>
                    <button className="ef-add" disabled={!it.available} onClick={() => { add({ id: it.id, name: it.name, price: it.price, image_url: it.image }, 1); toast.success(t("Adicionado ao carrinho")); }}>
                      {it.available ? t("Adicionar ao carrinho") : t("Esgotado")}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
