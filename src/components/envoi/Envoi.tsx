import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { brl, catalogQuery, STORE } from "@/lib/store";
import { EvNav } from "./EvNav";
import { useT } from "@/lib/i18n";
import { StoreFooter } from "@/components/store/StoreFooter";
import { createPetals, type PetalEngine } from "./petals";
import "./envoi.css";

export type Ch = {
  slug: string; img: string; bg: string; ac: string; petals: string[]; ghost: string;
  no: string; label: string; h: string; em: string; sub: string; price: number;
  letter: string; sentFor: string; card: string; flip?: boolean;
};

export const CHAPTERS: Ch[] = [
  { slug: "buque", img: "cut-buque", bg: "#0c2c2b", ac: "#e9788d", petals: ["#b3162a", "#d02a3e", "#8e0f20"], ghost: "Rosas", no: "01", label: "A confissão", h: "Diga antes de", em: "as pétalas caírem.", sub: "Algumas coisas ficam melhor ditas em escarlate.", price: 189, letter: "Rosas vermelhas · rosas rosé · eucalipto", sentFor: "Primeiras vezes, últimas chances", card: "“Eu deveria ter dito antes.”" },
  { slug: "cartao", img: "cut-cartao", bg: "#ecd6d3", ac: "#b9707a", petals: ["#e7b1b6", "#d98a96", "#b3162a"], ghost: "Perdão", no: "02", label: "O pedido de desculpas", h: "Mais suave que", em: "um desculpa.", sub: "Para quando as palavras não saem sozinhas.", price: 39, letter: "Cartão artesanal · escrito à mão", sentFor: "Erros consertados, corações remendados", card: "“Deixa eu te compensar.”" },
  { slug: "cesta", img: "cut-cesta", bg: "#cfd8e0", ac: "#e0762a", petals: ["#f08a2c", "#f4b73a", "#e2552b", "#f7d56a"], ghost: "Gratidão", no: "03", label: "O agradecimento", h: "Gratidão em", em: "cores plenas.", sub: "Uma mesa inteira de obrigado.", price: 249, letter: "Girassol · rosas · frutas · croissants", sentFor: "Quem sempre esteve presente", card: "“Obrigado por tudo, de verdade.”" },
  { slug: "orquidea", img: "cut-orquidea", bg: "#14183f", ac: "#b9a6f2", petals: ["#6b7fe0", "#9bb0ff", "#f4d35e", "#ffffff"], ghost: "Calma", no: "04", label: "A boa noite", h: "Durma bem,", em: "meu bem.", sub: "Uma orquídea para guardar o descanso.", price: 169, letter: "Orquídea phalaenopsis branca · vaso", sentFor: "Noites longas, manhãs leves", card: "“Descansa. Eu fico aqui.”" },
  { slug: "coroa", img: "cut-coroa", bg: "#dde2d6", ac: "#6f8470", petals: ["#ffffff", "#e9e9f2", "#b9a9d8", "#9bb48f"], ghost: "Saudade", no: "05", label: "A despedida", h: "Para tudo que", em: "você foi.", sub: "Presença e respeito, quando é hora de se despedir.", price: 420, letter: "Coroa de flores brancas · folhagens", sentFor: "Despedidas e homenagens", card: "“Fica a lembrança de você.”" },
  { slug: "buque", img: "cut-buque", bg: "#e8a8c4", ac: "#9b1b58", petals: ["#d9467f", "#f08ab4", "#8e2d9c", "#ffd1e3"], ghost: "Parabéns", no: "06", label: "O aniversário", h: "Mais um ano,", em: "mais você.", sub: "Para celebrar quem você é agora.", price: 189, letter: "Rosas rosé e vermelhas · eucalipto", sentFor: "Aniversários e recomeços", card: "“Que este ano seja todo seu.”", flip: true },
];

export const CREAM = "#ece7e0";
const C0 = 2.5, CH = 1.65, F0 = C0 + CH * 6, TOTAL = F0 + 3.4;

export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i]! - v) * t)).join(",")})`; };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

const ANCHORS: [number, string][] = [
  [0, CREAM], [1.6, CREAM], [2.0, "#9a1226"], [2.4, "#2a0509"], [C0 + 0.3, CHAPTERS[0]!.bg],
  ...CHAPTERS.flatMap((c, i): [number, string][] => [[C0 + CH * i + 0.3, c.bg], [C0 + CH * (i + 1) - 0.1, c.bg]]),
  [F0 + 0.55, CREAM],
];
function bgAt(s: number) {
  for (let i = 0; i < ANCHORS.length - 1; i++) {
    const [s0, c0] = ANCHORS[i]!, [s1, c1] = ANCHORS[i + 1]!;
    if (s >= s0 && s <= s1) return mix(c0, c1, s1 === s0 ? 1 : clamp((s - s0) / (s1 - s0)));
  }
  return s < 0 ? CREAM : CREAM;
}

export function Envoi() {
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { data } = useQuery(catalogQuery);

  const info = CHAPTERS.map((c) => {
    const cat = data?.categories.find((x) => x.image_url?.includes(c.slug));
    const prices = data?.products.filter((p) => p.category_id === cat?.id && p.available).map((p) => p.price) ?? [];
    return { price: prices.length ? Math.min(...prices) : c.price, hash: cat ? `cat-${cat.id}` : undefined };
  });

  useEffect(() => {
    const root = stage.current, tr = track.current, cv = canvas.current;
    if (!root || !tr || !cv) return;
    let engine: PetalEngine | null = null;
    try { engine = createPetals(cv); } catch { engine = null; }
    const q = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    const chEls = q("[data-ch]");
    const intro = root.querySelector<HTMLElement>("[data-intro]")!;
    const word = root.querySelector<HTMLElement>("[data-word]")!;
    const hint = root.querySelector<HTMLElement>("[data-hint]")!;
    const fin = root.querySelector<HTMLElement>("[data-fin]")!;
    const finRow = root.querySelector<HTMLElement>("[data-finrow]")!;
    const finA = root.querySelector<HTMLElement>("[data-fina]")!;
    const finB = root.querySelector<HTMLElement>("[data-finb]")!;
    const shake = root.querySelector<HTMLElement>("[data-shake]")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let sm = -1, prev = -1, raf = 0;
    const lastU = CHAPTERS.map(() => -1);
    const t0 = performance.now();
    const onResize = () => { engine?.resize(); tr.style.height = `${(TOTAL + 1) * window.innerHeight}px`; };
    onResize();
    window.addEventListener("resize", onResize);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const vh = window.innerHeight;
      const mob = window.innerWidth <= 820;
      const s = Math.max(0, (window.scrollY - tr.offsetTop) / vh);
      if (sm < 0) { sm = s; prev = s; }
      sm += (s - sm) * (reduce ? 1 : 0.1);
      const vel = (sm - prev) * 60; prev = sm;
      const t = (performance.now() - t0) / 1000;

      // background + fg
      const bg = bgAt(sm);
      root.style.background = bg;
      const rgb = bg.match(/\d+/g)!.map(Number);
      const lum = (0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!) / 255;
      root.style.setProperty("--fg", lum < 0.45 ? "#f3ede4" : "#2a2420");
      root.style.setProperty("--ld", lum < 0.45 ? "1" : "0");

      // intro
      const ringAmt = clamp(sm / 0.9, 0, 1) + clamp((sm - 0.9) / 0.8, 0, 1);
      const roseIn = clamp((sm - 0.75) / 0.5);
      const d = clamp((sm - 1.45) / 0.8);
      const roseScale = (0.5 + 0.5 * ease(clamp((sm - 0.75) / 0.8))) * (1 + Math.pow(d, 3) * 26);
      const roseOpacity = roseIn * (1 - clamp((d - 0.88) / 0.12));
      intro.style.opacity = String(1 - clamp((sm - 1.9) / 0.3));
      word.style.opacity = String(1 - clamp((sm - 0.15) / 0.55));
      word.style.transform = `translateY(${clamp(sm / 0.7) * 30}px)`;
      hint.style.opacity = String(0.45 * (1 - clamp(sm / 0.2)));

      // chapters
      let activeAc = CHAPTERS[0]!.ac, pal = CHAPTERS[0]!.petals;
      CHAPTERS.forEach((c, i) => {
        const el = chEls[i]!;
        const u = (sm - (C0 + CH * i)) / CH;
        const on = u > -0.04 && u < 1.04;
        el.style.visibility = on ? "visible" : "hidden";
        if (u > 0 && u < 1) { activeAc = c.ac; pal = c.petals; }
        if (!on) { lastU[i] = u; return; }
        const inn = ease(u / 0.2), out = ease((u - 0.8) / 0.2);
        el.style.opacity = String(clamp(u / 0.1 + 0.2) * (1 - clamp((u - 0.9) / 0.1)));
        const bq = el.querySelector<HTMLElement>(".ev-bq")!;
        const bob = Math.sin(t * 1.3 + i) * 6;
        bq.style.transform = `translateY(${(1 - inn) * 14 + out * -5}vh) translateY(${bob}px) scale(${(0.55 + 0.45 * inn) * (1 + 0.28 * out)}) rotate(${(1 - inn) * -9 + out * 7}deg)`;
        bq.style.opacity = String(clamp(inn * 1.4) * (1 - clamp(out * 1.25)));
        const lt = ease((u - 0.1) / 0.16) * (1 - ease((u - 0.82) / 0.12));
        const left = el.querySelector<HTMLElement>(".ev-left")!;
        left.style.opacity = String(lt);
        left.style.transform = `translate(${(1 - ease((u - 0.1) / 0.16)) * -34 - out * 26}px, ${mob ? "0px" : "-50%"})`;
        const right = el.querySelector<HTMLElement>(".ev-right")!;
        const rt = ease((u - 0.16) / 0.16) * (1 - ease((u - 0.8) / 0.12));
        right.style.opacity = String(rt);
        right.style.transform = `translate(${(1 - ease((u - 0.16) / 0.16)) * 34 + out * 26}px, ${mob ? "0px" : "-50%"})`;
        const gh = el.querySelector<HTMLElement>(".ev-ghost")!;
        gh.style.transform = `translate(calc(-50% + ${(u - 0.5) * -120}px), -50%)`;
        // bursts when crossing
        const p = lastU[i]!;
        if (p > -1 || lastU[i] !== -1) {
          for (const th of [0.04, 0.84]) {
            if ((p < th && u >= th) || (p > th && u <= th)) engine?.storm(th > 0.5 ? 2.3 : 1.1, c.petals, u >= p ? 1 : -1);
          }
        }
        lastU[i] = u;
      });

      // finale
      const fa = (sm - F0) / 1.0;
      const finOn = sm > F0 - 0.05;
      fin.style.visibility = finOn ? "visible" : "hidden";
      fin.style.opacity = String(clamp((sm - F0 + 0.05) / 0.2));
      finRow.style.transform = `translateY(${(1 - ease(fa)) * 42}vh)`;
      const swap = clamp((sm - (F0 + 1.55)) / 0.35);
      finA.style.opacity = String(ease((sm - F0 - 0.25) / 0.3) * (1 - swap));
      finA.style.transform = `translateY(${swap * -20}px)`;
      finB.style.opacity = String(swap);
      finB.style.transform = `translateY(${(1 - swap) * 24}px)`;
      finB.style.pointerEvents = swap > 0.6 ? "auto" : "none";

      let rib = { p: -1, color: "#9b1b30" };
      for (let k = 0; k <= CHAPTERS.length; k++) {
        const b = k === 0 ? C0 - 0.05 : C0 + CH * k;
        const p = (sm - (b - 0.55)) / 1.1;
        if (p > 0 && p < 1) rib = { p, color: (CHAPTERS[Math.min(k, CHAPTERS.length - 1)]!).ac };
      }
      if (engine) engine.frame({ ribbon: rib, sm, vel: reduce ? 0 : vel, ring: ringAmt, roseScale, roseOpacity, roseSpin: t * 0.12 + sm * 0.8, palette: pal, t });
      root.style.setProperty("--ac", activeAc);
    };
    raf = requestAnimationFrame(loop);

    // shake cursor
    const move = (e: PointerEvent) => {
      const over = (e.target as HTMLElement)?.closest?.(".ev-bq");
      shake.style.opacity = over ? "1" : "0";
      shake.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    const click = (e: MouseEvent) => {
      const bq = (e.target as HTMLElement)?.closest?.(".ev-bq") as HTMLElement | null;
      if (!bq) return;
      bq.classList.remove("shake"); void bq.offsetWidth; bq.classList.add("shake");
      const i = Number(bq.dataset['i']);
      engine?.storm(1.4, CHAPTERS[i]!.petals, Math.random() > 0.5 ? 1 : -1);
    };
    root.addEventListener("pointermove", move);
    root.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("click", click);
      engine?.dispose();
    };
  }, []);

  return (
    <div className="ev">
      <div className="ev-track" ref={track} style={{ height: `${(TOTAL + 1) * 100}vh` }}>
        <div className="ev-stage" ref={stage}>
          <EvNav />

          <div className="ev-intro" data-intro>
            <div className="ev-cur" />
            <div className="ev-word" data-word>floratta.<small>{t("CARTAS, ENTREGUES EM FLORES")}</small></div>
          </div>
          <div className="ev-scrollhint" data-hint>{t("ROLE")}</div>

          {CHAPTERS.map((c, i) => (
            <section className="ev-ch" data-ch key={i} style={{ ["--ac" as string]: c.ac, color: c.bg === "#14183f" || c.bg === "#0c2c2b" ? "#f3ede4" : "#2a2420" }}>
              <div className="ev-ghost">{t(c.ghost)}</div>
              <div className="ev-left">
                <div className="ev-no"><span>Nº {c.no}</span><i /><span>{t(c.label)}</span></div>
                <h2 className="ev-h">{t(c.h)}<em>{t(c.em)}</em></h2>
                <p className="ev-sub">{t(c.sub)}</p>
                <Link to="/produtos" {...(info[i]!.hash ? { hash: info[i]!.hash } : {})} className="ev-send">{t("Enviar esta carta")} <b>{brl(info[i]!.price)}</b></Link>
              </div>
              <div className="ev-bq" data-i={i}><img src={`/images/${c.img}.png`} alt={t(c.label)} style={c.flip ? { filter: "hue-rotate(-12deg) saturate(1.1)", transform: "scaleX(-1)" } : undefined} /></div>
              <div className="ev-right">
                <dl><dt>{t("Na carta")}</dt><dd>{t(c.letter)}</dd></dl>
                <dl><dt>{t("Enviada para")}</dt><dd>{t(c.sentFor)}</dd></dl>
                <dl><dt>{t("O cartão diz")}</dt><dd className="q">{t(c.card)}</dd></dl>
              </div>
              <div className="ev-stamp">{STORE.city.toUpperCase()}<br />FLORATTA<br />Nº {c.no}</div>
            </section>
          ))}

          <div className="ev-fin" data-fin>
            <div className="ev-fin-t">
              <div data-fina style={{ position: "absolute", left: 0, right: 0 }}>
                <h2>{t("Seis cartas.")}<em>{t("Todo sentimento.")}</em></h2>
              </div>
              <div data-finb style={{ opacity: 0 }}>
                <h2>{t("O que você")}<em>{t("vai dizer?")}</em></h2>
                <p>{t("Escolha o buquê, escreva o cartão e nós entregamos em Cabo Frio e região no mesmo dia.")}</p>
                <Link to="/produtos" className="ev-cta"><i />{t("Escreva sua carta")} →</Link>
              </div>
            </div>
            <div className="ev-fin-row" data-finrow>
              {CHAPTERS.map((c, i) => <img key={i} src={`/images/${c.img}.png`} alt="" loading="lazy" style={i === 5 ? { transform: "scaleX(-1)" } : undefined} />)}
            </div>
          </div>

          <div className="ev-shake" data-shake>{t("BALANÇAR")}</div>
          <canvas className="ev-canvas" ref={canvas} />
        </div>
      </div>
      <StoreFooter />
    </div>
  );
}
