import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { brl, STORE } from "@/lib/store";
import { CHAPTERS, CREAM, clamp, ease, mix } from "./Envoi";
import { EvNav } from "./EvNav";
import { Faq, type FaqItem } from "./Faq";
import { useT } from "@/lib/i18n";
import { StoreFooter } from "@/components/store/StoreFooter";
import { createPetals, type PetalEngine } from "./petals";
import "./envoi.css";
import "./produtos.css";

export type Item = { id: string; name: string; desc: string; price: number; old: number | null; image: string; cat: string; catId: string; theme: number; available: boolean; demo?: boolean; flip?: boolean };

const SLUGS = ["buque", "cartao", "cesta", "orquidea", "coroa"];
const THEME_OF: Record<string, number> = { buque: 0, cartao: 1, cesta: 2, orquidea: 3, coroa: 4 };

export const FALLBACK: Item[] = [
  { name: "Buquê de rosas vermelhas e rosé", price: 189, cat: "Buquês", theme: 0, image: "cut-buque" },
  { name: "Buquê rosé de aniversário", price: 169, cat: "Buquês", theme: 5, image: "cut-buque", flip: true },
  { name: "Buquê clássico com eucalipto", price: 149, cat: "Buquês", theme: 0, image: "cut-buque", flip: true },
  { name: "Cartão com coração", price: 39, cat: "Cartões", theme: 1, image: "cut-cartao" },
  { name: "Cesta de café da manhã", price: 249, cat: "Cestas", theme: 2, image: "cut-cesta" },
  { name: "Orquídea branca no vaso", price: 169, cat: "Orquídeas", theme: 3, image: "cut-orquidea" },
  { name: "Coroa de flores brancas", price: 420, cat: "Coroas", theme: 4, image: "cut-coroa" },
].map((x, i) => ({ id: `demo-${i}`, desc: "Montado à mão no ateliê, com flores frescas escolhidas no dia.", old: null, catId: x.cat, available: true, demo: true, ...x, image: `/images/${x.image}.png` }));

const cache = new Map<string, Promise<string>>();
/** Tira o fundo branco de fotos de estúdio (flood-fill a partir das bordas). Se não der (CORS), devolve a foto original. */
function cutout(url: string): Promise<string> {
  if (/\/images\/cut-/.test(url)) return Promise.resolve(url);
  const hit = cache.get(url);
  if (hit) return hit;
  const p = new Promise<string>((res) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const k = Math.min(1, 640 / Math.max(img.width, img.height));
        const w = Math.round(img.width * k), h = Math.round(img.height * k);
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(img, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h), px = d.data;
        const near = (i: number) => px[i]! > 236 && px[i + 1]! > 236 && px[i + 2]! > 236;
        const seen = new Uint8Array(w * h), stack: number[] = [];
        const push = (xx: number, yy: number) => { const q = yy * w + xx; if (!seen[q] && near(q * 4)) { seen[q] = 1; stack.push(q); } };
        for (let i = 0; i < w; i++) { push(i, 0); push(i, h - 1); }
        for (let j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
        let hits = 0;
        while (stack.length) {
          const q = stack.pop()!; hits++; px[q * 4 + 3] = 0;
          const xx = q % w, yy = (q / w) | 0;
          if (xx > 0) push(xx - 1, yy); if (xx < w - 1) push(xx + 1, yy); if (yy > 0) push(xx, yy - 1); if (yy < h - 1) push(xx, yy + 1);
        }
        if (hits < w * h * 0.08) return res(url); // não era foto de fundo branco
        x.putImageData(d, 0, 0);
        res(c.toDataURL("image/png"));
      } catch { res(url); }
    };
    img.onerror = () => res(url);
    img.src = url;
  });
  cache.set(url, p);
  return p;
}

export function Cut({ src, alt, raw, flip }: { src: string; alt: string; raw?: boolean; flip?: boolean }) {
  const [s, setS] = useState(src);
  useEffect(() => { let on = true; cutout(src).then((u) => on && setS(u)); return () => { on = false; }; }, [src]);
  const multiply = raw || (s === src && !/\/images\/cut-/.test(src));
  return <img src={s} alt={alt} style={{ ...(multiply ? { mixBlendMode: "multiply" as const } : {}), ...(flip ? { transform: "scaleX(-1)" } : {}) }} />;
}

const IL = 1.6, S0 = -0.5;

function bgAt(s: number, items: Item[]) {
  const a: [number, string][] = [[-1, CHAPTERS[items[0]?.theme ?? 0]!.bg]];
  items.forEach((it, i) => { const bg = CHAPTERS[it.theme]!.bg; a.push([S0 + IL * i + 0.3, bg], [S0 + IL * (i + 1) - 0.1, bg]); });
  a.push([S0 + IL * items.length + 0.55, CREAM]);
  for (let i = 0; i < a.length - 1; i++) {
    const [s0, c0] = a[i]!, [s1, c1] = a[i + 1]!;
    if (s >= s0 && s <= s1) return mix(c0, c1, s1 === s0 ? 1 : clamp((s - s0) / (s1 - s0)));
  }
  return CREAM;
}

const FAQ: FaqItem[] = [
  { q: "Como funciona a entrega?", a: "Entregamos em Cabo Frio e região. O frete é calculado pelo CEP ao finalizar o pedido. Se o seu endereço ainda não estiver na área de entrega, você pode escolher retirada ou falar conosco pelo WhatsApp." },
  { q: "Posso retirar o pedido na loja?", a: "Pode, sim. A retirada é grátis, na Rua Rui Barbosa, 693, Centro, Cabo Frio - RJ." },
  { q: "Quais são as formas de pagamento?", a: "Pelo site, você paga com Pix, cartão de crédito ou débito. Quando disponível, o checkout também mostra pagamento na entrega." },
  { q: "Posso agendar a entrega para outro dia?", a: "Quando o agendamento está disponível, você escolhe a data e o horário no checkout." },
  { q: "Preciso de algo que não está no site. E agora?", a: "Fale com a gente pelo WhatsApp: personalizamos do seu jeito." },
  { q: "Como acompanho meu pedido?", a: "Entre na sua conta e abra “Meus pedidos” para ver o andamento." },
];

export function Scene({ items, jump }: { items: Item[]; jump?: string | undefined }) {
  const { add } = useCart();
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [qty, setQty] = useState<Record<string, number>>({});

  const N = items.length;
  const total = S0 + IL * N + 2.2;

  useEffect(() => {
    const root = stage.current, tr = track.current, cv = canvas.current;
    if (!root || !tr || !cv) return;
    let engine: PetalEngine | null = null;
    try { engine = createPetals(cv); } catch { engine = null; }
    const secs = Array.from(root.querySelectorAll<HTMLElement>("[data-it]"));
    const fin = root.querySelector<HTMLElement>("[data-fin]")!;
    const shake = root.querySelector<HTMLElement>("[data-shake]")!;
    const dots = Array.from(root.querySelectorAll<HTMLElement>("[data-dot]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lastU = items.map(() => -9);
    const t0 = performance.now();
    let sm = -1, prev = 0, raf = 0;
    const onResize = () => { engine?.resize(); tr.style.height = `${(total + 1) * window.innerHeight}px`; };
    onResize();
    window.addEventListener("resize", onResize);
    const first = items[0]!;
    engine?.storm(1.6, CHAPTERS[first.theme]!.petals, 1);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const vh = window.innerHeight;
      const mob = window.innerWidth <= 820;
      const s = Math.max(0, (window.scrollY - tr.offsetTop) / vh);
      if (sm < 0) { sm = s; prev = s; }
      sm += (s - sm) * (reduce ? 1 : 0.1);
      const vel = (sm - prev) * 60; prev = sm;
      const t = (performance.now() - t0) / 1000;
      const bg = bgAt(sm, items);
      root.style.background = bg;
      const rgb = bg.match(/\d+/g)!.map(Number);
      { const dk = (0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!) / 255 < 0.45; root.style.setProperty("--fg", dk ? "#f3ede4" : "#2a2420"); root.style.setProperty("--ld", dk ? "1" : "0"); }
      let pal = CHAPTERS[first.theme]!.petals, act = 0;
      items.forEach((it, i) => {
        const th = CHAPTERS[it.theme]!, el = secs[i]!;
        const u = (sm - (S0 + IL * i)) / IL;
        const on = u > -0.04 && u < 1.04;
        el.style.visibility = on ? "visible" : "hidden";
        if (u > 0 && u < 1) { pal = th.petals; act = i; }
        if (!on) { lastU[i] = u; return; }
        const inn = ease(u / 0.2), out = ease((u - 0.8) / 0.2);
        el.style.opacity = String(clamp(u / 0.1 + 0.2) * (1 - clamp((u - 0.9) / 0.1)));
        const bq = el.querySelector<HTMLElement>(".ev-bq")!;
        bq.style.transform = `translateY(${(1 - inn) * 14 - out * 5}vh) translateY(${Math.sin(t * 1.3 + i) * 6}px) scale(${(0.55 + 0.45 * inn) * (1 + 0.28 * out)}) rotate(${(1 - inn) * -9 + out * 7}deg)`;
        bq.style.opacity = String(clamp(inn * 1.4) * (1 - clamp(out * 1.25)));
        const lt = ease((u - 0.1) / 0.16) * (1 - ease((u - 0.82) / 0.12));
        const left = el.querySelector<HTMLElement>(".ev-left")!;
        left.style.opacity = String(lt);
        left.style.transform = `translate(${(1 - ease((u - 0.1) / 0.16)) * -34 - out * 26}px, ${mob ? "0px" : "-50%"})`;
        el.querySelector<HTMLElement>(".ev-ghost")!.style.transform = `translate(calc(-50% + ${(u - 0.5) * -120}px), -50%)`;
        left.style.pointerEvents = lt > 0.6 ? "auto" : "none";
        const p = lastU[i]!;
        if (p > -9) for (const x of [0.04, 0.84]) if ((p < x && u >= x) || (p > x && u <= x)) engine?.storm(x > 0.5 ? 2.2 : 1.1, th.petals, u >= p ? 1 : -1);
        lastU[i] = u;
      });
      dots.forEach((d, i) => d.classList.toggle("on", i === act));
      const fa = ease((sm - (S0 + IL * N - 0.3)) / 0.6);
      fin.style.visibility = fa > 0.01 ? "visible" : "hidden";
      fin.style.opacity = String(fa);
      fin.style.pointerEvents = fa > 0.6 ? "auto" : "none";
      let rib = { p: -1, color: "#9b1b30" };
      for (let k = 1; k <= N; k++) {
        const p = (sm - (S0 + IL * k - 0.55)) / 1.1;
        if (p > 0 && p < 1) rib = { p, color: CHAPTERS[items[Math.min(k, N - 1)]!.theme]!.ac };
      }
      engine?.frame({ ribbon: rib, sm, vel: reduce ? 0 : vel, ring: 0, roseScale: 0, roseOpacity: 0, roseSpin: 0, palette: pal, t });
    };
    raf = requestAnimationFrame(loop);
    const move = (e: PointerEvent) => { const o = (e.target as HTMLElement)?.closest?.(".ev-bq"); shake.style.opacity = o ? "1" : "0"; shake.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; };
    const click = (e: MouseEvent) => {
      const bq = (e.target as HTMLElement)?.closest?.(".ev-bq") as HTMLElement | null;
      if (!bq) return;
      bq.classList.remove("shake"); void bq.offsetWidth; bq.classList.add("shake");
      engine?.storm(1.4, CHAPTERS[items[Number(bq.dataset["i"])]!.theme]!.petals, Math.random() > 0.5 ? 1 : -1);
    };
    root.addEventListener("pointermove", move); root.addEventListener("click", click);
    // salto para categoria (#cat-<id>)
    if (jump) { const idx = items.findIndex((i) => `cat-${i.catId}` === jump); if (idx > 0) window.scrollTo(0, (S0 + IL * idx + 0.55) * window.innerHeight); }
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); root.removeEventListener("pointermove", move); root.removeEventListener("click", click); engine?.dispose(); };
  }, [items, total, jump, N]);

  const goTo = (i: number) => window.scrollTo({ top: (S0 + IL * i + 0.55) * window.innerHeight, behavior: "smooth" });

  return (
    <div className="ev ep">
      <div className="ev-track" ref={track} style={{ height: `${(total + 1) * 100}vh` }}>
        <div className="ev-stage" ref={stage}>
          <EvNav />
          {items.map((it, i) => {
            const th = CHAPTERS[it.theme]!;
            const q = qty[it.id] ?? 1;
            const dark = th.bg === "#14183f" || th.bg === "#0c2c2b";
            const off = it.old && it.old > it.price ? Math.round((1 - it.price / it.old) * 100) : 0;
            return (
              <section className="ev-ch" data-it key={it.id} style={{ ["--ac" as string]: th.ac, color: dark ? "#f3ede4" : "#2a2420" }}>
                <div className="ev-ghost">{t(it.cat)}</div>
                <div className="ev-left">
                  <h2 className="ev-h ep-h">{t(it.name)}<em>{brl(it.price)}{off > 0 && <small> −{off}%</small>}</em></h2>
                  {it.desc && <p className="ev-sub ep-sub">{t(it.desc)}</p>}
                  <div className="ep-buy">
                    <div className="ep-qty">
                      <button aria-label="Diminuir" onClick={() => setQty({ ...qty, [it.id]: Math.max(1, q - 1) })}>−</button>
                      <span>{q}</span>
                      <button aria-label="Aumentar" onClick={() => setQty({ ...qty, [it.id]: q + 1 })}>+</button>
                    </div>
                    <span className={`ep-av${it.available ? "" : " off"}`}>{it.available ? t("Disponível") : t("Esgotado")}</span>
                    <button disabled={!it.available} className="ev-send ep-add" onClick={() => { add({ id: it.id, name: it.name, price: it.price, image_url: it.image }, q); toast.success(t("Adicionado ao carrinho")); }}>
                      {t("Adicionar ao carrinho")} <b>{brl(it.price * q)}</b>
                    </button>
                  </div>
                </div>
                <div className="ev-bq" data-i={i}><Cut src={it.image} alt={it.name} flip={!!it.flip} /></div>
                <div className="ev-stamp">{STORE.city.toUpperCase()}<br />FLORATTA</div>
              </section>
            );
          })}
          <div className="ev-fin ep-fin" data-fin>
            <div className="ev-fin-t" style={{ top: "26vh" }}>
              <h2>{t("Não encontrou o que gostaria?")}<em>{t("Personalizamos do seu jeito.")}</em></h2>
              <p>{t("Diga-nos o que você imagina e preparamos um orçamento sob medida.")}</p>
              <a href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent("Olá, Floratta! Não encontrei o que gostaria no site e queria fazer um orçamento personalizado.")}`} target="_blank" rel="noopener noreferrer" className="ev-cta"><i />{t("Fazer orçamento")} →</a>
            </div>
          </div>
          <nav className="ep-dots" aria-label={t("Produtos")}>
            {items.map((it, i) => <button key={it.id} data-dot aria-label={it.name} title={it.name} onClick={() => goTo(i)} />)}
          </nav>
          <div className="ev-shake" data-shake>{t("BALANÇAR")}</div>
          <canvas className="ev-canvas" ref={canvas} />
        </div>
      </div>
      <div className="pg-after"><Faq items={FAQ} /></div>
      <StoreFooter />
    </div>
  );
}
