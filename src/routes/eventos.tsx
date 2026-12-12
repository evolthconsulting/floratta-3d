import { createFileRoute, Link } from "@tanstack/react-router";
import { PenLine, Sparkles, Truck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageLayout } from "@/components/envoi/PageLayout";
import { PetalCanvas } from "@/components/envoi/PetalCanvas";
import { CHAPTERS } from "@/components/envoi/Envoi";
import { Faq, type FaqItem } from "@/components/envoi/Faq";
import { STORE } from "@/lib/store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/eventos")({
  head: () => ({
    meta: [
      { title: "Eventos | Floratta Floricultura" },
      { name: "description", content: "Flores para casamentos, aniversários, eventos corporativos e homenagens em Cabo Frio - RJ. Peça um orçamento pelo WhatsApp." },
      { property: "og:title", content: "Eventos | Floratta Floricultura" },
      { property: "og:description", content: "Flores para os momentos que merecem ser lembrados. Peça seu orçamento." },
    ],
  }),
  component: Eventos,
});

const OCASIOES = [
  { t: "Casamentos", d: "Buquês, arranjos e flores para a cerimônia e a festa.", more: "Flores que acompanham toda a celebração, do buquê da noiva à decoração do espaço, no estilo e nas cores que combinam com vocês.", ex: ["Buquê de noiva e de daminhas", "Arranjos para o altar e o corredor", "Centros de mesa", "Lapelas e corsages"], theme: 1, img: "buque" },
  { t: "Aniversários", d: "Cestas e arranjos para celebrar quem você ama.", more: "Presentes e decoração para surpreender quem faz aniversário ou deixar a festa ainda mais bonita.", ex: ["Cesta de café da manhã", "Buquê para presentear", "Arranjo para a mesa do bolo", "Cartão com recado"], theme: 2, img: "cesta" },
  { t: "Eventos corporativos", d: "Arranjos e plantas para recepções, lançamentos e ambientes.", more: "Arranjos e plantas que recebem bem clientes e convidados e valorizam o ambiente da sua empresa.", ex: ["Arranjo para recepção", "Orquídeas para mesas e salas", "Presentes para clientes e equipe", "Decoração de lançamentos e palestras"], theme: 3, img: "orquidea" },
  { t: "Homenagens", d: "Coroas e arranjos para despedidas, com respeito e cuidado.", more: "Coroas e arranjos para despedidas e homenagens, preparados com respeito e discrição.", ex: ["Coroa de flores", "Arranjo para velório e missa", "Buquê de homenagem", "Cartão com mensagem"], theme: 4, img: "coroa" },
  { t: "Chás e celebrações", d: "Detalhes florais e cartões para encontros íntimos.", more: "Detalhes florais para encontros pequenos e cheios de carinho, em que cada flor faz diferença.", ex: ["Arranjos para a mesa", "Mini buquês de lembrança", "Cartões personalizados", "Decoração do ambiente"], theme: 5, img: "cartao" },
  { t: "Formaturas e festas", d: "Flores para marcar o dia em grande estilo.", more: "Flores para marcar o grande dia, da entrega do diploma à festa de comemoração.", ex: ["Buquê para o formando", "Arranjos para o salão", "Presentes para pais e padrinhos", "Decoração de mesas e entrada"], theme: 0, img: "buque" },
];

const PASSOS = [
  { t: "Conte sobre o evento", d: "Tipo de ocasião, data, local e número de convidados. Quanto mais detalhes, melhor.", tags: ["Tipo de ocasião", "Data e local", "Convidados"], icon: PenLine, ac: "#b9707a" },
  { t: "Receba a proposta", d: "Respondemos pelo WhatsApp com as opções de flores e arranjos para o seu orçamento.", tags: ["Opções de flores", "Valores", "Ajustes ao seu gosto"], icon: Sparkles, ac: "#c4642a" },
  { t: "Combine a entrega", d: "Fechamos data, horário e endereço para as flores chegarem no momento certo.", tags: ["Data e horário", "Endereço", "Entrega"], icon: Truck, ac: "#6f8470" },
];

const FAQ: FaqItem[] = [
  { q: "Como peço um orçamento para o meu evento?", a: "Preencha o formulário desta página: a mensagem abre no WhatsApp da loja, já pronta para enviar. Também é possível chamar direto pelo WhatsApp." },
  { q: "Com quanta antecedência devo pedir?", a: "Quanto antes, melhor. Informe a data do evento e confirmamos a disponibilidade no orçamento." },
  { q: "Posso escolher as flores e as cores?", a: "Sim. Conte o estilo e as cores que você imagina e adaptamos as sugestões ao seu gosto e ao seu orçamento." },
  { q: "Vocês entregam no local do evento?", a: "Combinamos data, horário e endereço da entrega junto com o orçamento, para as flores chegarem no momento certo." },
  { q: "Meu tipo de evento não está na lista. E agora?", a: "Fale com a gente pelo WhatsApp e conte o que você precisa: personalizamos do seu jeito." },
];

function useSlider() {
  const ref = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ prev: false, next: true, pct: 0 });
  const upd = () => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setSt({ prev: el.scrollLeft > 4, next: el.scrollLeft < max - 4, pct: max > 0 ? el.scrollLeft / max : 1 });
  };
  useEffect(() => {
    upd();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    let down = false, x0 = 0, l0 = 0, moved = false;
    const pd = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; l0 = el.scrollLeft; };
    const pm = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) { moved = true; el.classList.add("drag"); } el.scrollLeft = l0 - dx; };
    const pu = () => { if (!down) return; down = false; el.classList.remove("drag"); };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu); el.addEventListener("click", click, true);
    return () => { ro.disconnect(); el.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu); el.removeEventListener("click", click, true); };
  }, []);
  const go = (d: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".pg-card");
    el.scrollBy({ left: d * ((card?.offsetWidth ?? 320) + 18), behavior: "smooth" });
  };
  return { ref, st, upd, go };
}

/** Etapas em linha horizontal: o fio se preenche conforme a seção é rolada. */
function Steps() {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const el = box.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.82 - r.top) / (r.height * 0.9 + window.innerHeight * 0.2)));
      setPct((x) => (Math.abs(x - p) < 0.004 ? x : p));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="pg-hw" ref={box}>
      <div className="pg-hw-rail" aria-hidden><i style={{ width: `${pct * 100}%` }} /></div>
      {PASSOS.map((p, i) => {
        const Icon = p.icon;
        const state = pct >= (i + 0.55) / PASSOS.length ? "done" : pct >= i / PASSOS.length - 0.02 ? "on" : "";
        return (
          <article key={p.t} className={`pg-hw-step ${state}`} style={{ ["--ac" as string]: p.ac }}>
            <span className="pg-hw-dot" aria-hidden />
            <div className="pg-hw-ico"><Icon size={22} strokeWidth={1.5} /></div>
            <h3>{t(p.t)}</h3>
            <p>{t(p.d)}</p>
            <ul>{p.tags.map((g) => <li key={g}>{t(g)}</li>)}</ul>
          </article>
        );
      })}
    </div>
  );
}

function Eventos() {
  const t = useT();
  const sl = useSlider();
  const [det, setDet] = useState<number | null>(null);
  const [f, setF] = useState({ nome: "", tipo: OCASIOES[0]!.t, data: "", local: "", convidados: "", msg: "" });
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const data = f.data ? new Date(`${f.data}T12:00`).toLocaleDateString("pt-BR") : "a combinar";
    const txt = [`Olá, Floratta! Gostaria de um orçamento para evento.`, `Nome: ${f.nome}`, `Tipo: ${f.tipo}`, `Data: ${data}`, `Local: ${f.local || "a combinar"}`, f.convidados && `Convidados: ${f.convidados}`, f.msg && `Detalhes: ${f.msg}`].filter(Boolean).join("\n");
    window.open(`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(txt)}`, "_blank", "noopener");
  };
  useEffect(() => {
    if (det === null) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setDet(null);
    window.addEventListener("keydown", k);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = prev; };
  }, [det]);
  const d = det === null ? null : OCASIOES[det]!;
  const dth = d ? CHAPTERS[d.theme]! : null;
  const quote = (tipo: string) => { setF((x) => ({ ...x, tipo })); setDet(null); setTimeout(() => document.getElementById("orcamento")?.scrollIntoView({ behavior: "smooth" }), 60); };

  return (
    <PageLayout>
      <main className="pg">
        <section className="pg-hero" style={{ background: "#ecd6d3", ["--ac" as string]: "#b9707a" }}>
          <PetalCanvas palette={CHAPTERS[1]!.petals} ribbon="#b9707a" />
          <div className="pg-in">
            <div>
              <h1 className="pg-h">{t("Seu evento,")}<em>{t("em flores.")}</em></h1>
              <p className="pg-lead">{t("Do casamento à homenagem: contamos com você para criar flores que contem a história do dia.")}</p>
              <div className="pg-btns">
                <a href="#orcamento" className="pg-pill">{t("Pedir orçamento")}</a>
                <Link to="/produtos" className="pg-pill ghost">{t("Ver produtos")}</Link>
              </div>
            </div>
            <div className="pg-fan" aria-hidden>
              <img src="/images/cut-cesta.png" alt="" /><img src="/images/cut-buque.png" alt="" /><img src="/images/cut-orquidea.png" alt="" />
            </div>
          </div>
        </section>

        <section className="pg-sec">
          <div data-rv><span className="ea-mono" style={{ opacity: 0.6 }}>{t("Ocasiões")}</span><h2>{t("Para cada")} <em>{t("momento.")}</em></h2><p className="pg-sub">{t("Escolha a ocasião e conte o que imagina. Adaptamos as flores ao seu estilo e ao seu orçamento.")}</p></div>
          <div className="pg-sl">
            <button type="button" className="pg-sl-btn prev" aria-label={t("Anterior")} disabled={!sl.st.prev} onClick={() => sl.go(-1)}>←</button>
            <button type="button" className="pg-sl-btn next" aria-label={t("Próxima")} disabled={!sl.st.next} onClick={() => sl.go(1)}>→</button>
            <div className="pg-track" ref={sl.ref} onScroll={sl.upd} aria-label={t("Ocasiões")}>
              {OCASIOES.map((o, i) => {
                const th = CHAPTERS[o.theme]!;
                const dark = th.bg === "#14183f" || th.bg === "#0c2c2b";
                return (
                  <article key={o.t} className="pg-card" tabIndex={0} role="button" aria-label={t(o.t)} onClick={() => setDet(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setDet(i))} data-rv style={{ background: th.bg, color: dark ? "#f3ede4" : "#2a2420", transitionDelay: `${(i % 3) * 80}ms` }}>
                    <img src={`/images/cut-${o.img}.png`} alt="" loading="lazy" draggable={false} style={i === 5 ? { transform: "scaleX(-1)" } : undefined} />
                    <h3>{t(o.t)}</h3>
                    <p>{t(o.d)}</p>
                    <span className="pg-card-more">{t("Ver detalhes")} +</span>
                  </article>
                );
              })}
            </div>
          </div>
          <div className="pg-prog" aria-hidden><i style={{ width: `${Math.max(12, sl.st.pct * 100)}%` }} /></div>
        </section>

        <section className="pg-sec">
          <div data-rv><span className="ea-mono" style={{ opacity: 0.6 }}>{t("Como funciona")}</span><h2>{t("Três passos,")} <em>{t("sem complicação.")}</em></h2></div>
          <Steps />
        </section>

        <section className="pg-sec" id="orcamento">
          <div data-rv><span className="ea-mono" style={{ opacity: 0.6 }}>{t("Orçamento")}</span><h2>{t("Conte o que você")} <em>{t("imagina.")}</em></h2><p className="pg-sub">{t("Preencha e envie: a mensagem abre no seu WhatsApp, já pronta.")}</p></div>
          <form className="pg-form" onSubmit={send} data-rv>
            <label>{t("Seu nome")}<input required value={f.nome} onChange={up("nome")} placeholder={t("Como podemos te chamar?")} /></label>
            <label>{t("Tipo de evento")}<select value={f.tipo} onChange={up("tipo")}>{OCASIOES.map((o) => <option key={o.t} value={o.t}>{t(o.t)}</option>)}<option value="Outro">{t("Outro")}</option></select></label>
            <label>{t("Data")}<input type="date" value={f.data} onChange={up("data")} /></label>
            <label>{t("Local ou cidade")}<input value={f.local} onChange={up("local")} placeholder={t("Onde será o evento?")} /></label>
            <label>{t("Convidados (aprox.)")}<input inputMode="numeric" value={f.convidados} onChange={up("convidados")} placeholder="Ex.: 80" /></label>
            <label className="full">{t("Detalhes")}<textarea rows={4} value={f.msg} onChange={up("msg")} placeholder={t("Cores, estilo, flores favoritas, orçamento…")} /></label>
            <div className="full"><button className="pg-pill" type="submit">{t("Enviar pelo WhatsApp")} →</button></div>
            <small>{t("Responderemos pelo WhatsApp")} {STORE.phone}.</small>
          </form>
        </section>
        <div className="pg-end" />
        <Faq items={FAQ} />
      </main>

      {d && dth && (
        <div className="pg-md" onClick={() => setDet(null)}>
          <div className="pg-md-box" role="dialog" aria-modal="true" aria-label={t(d.t)} onClick={(e) => e.stopPropagation()}>
            <div className="pg-md-art" style={{ background: dth.bg }}><img src={`/images/cut-${d.img}.png`} alt="" style={det === 5 ? { transform: "scaleX(-1)" } : undefined} /></div>
            <div className="pg-md-body">
              <button type="button" className="pg-md-x" aria-label={t("Fechar")} onClick={() => setDet(null)}><X size={18} /></button>
              <span className="ea-mono">{t("Ocasiões")}</span>
              <h3>{t(d.t)}</h3>
              <p>{t(d.more)}</p>
              <h4 className="ea-mono">{t("Exemplos de uso")}</h4>
              <ul>{d.ex.map((x) => <li key={x}>{t(x)}</li>)}</ul>
              <div className="pg-btns">
                <button type="button" className="pg-pill" onClick={() => quote(d.t)}>{t("Pedir orçamento")}</button>
                <button type="button" className="pg-pill ghost" onClick={() => setDet(null)}>{t("Fechar")}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
