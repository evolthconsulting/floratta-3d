import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { PageLayout } from "@/components/envoi/PageLayout";
import { PetalCanvas } from "@/components/envoi/PetalCanvas";
import { CHAPTERS } from "@/components/envoi/Envoi";
import { Faq, type FaqItem } from "@/components/envoi/Faq";
import { SocialIcon } from "@/components/envoi/SocialIcons";
import { STORE } from "@/lib/store";
import { SOCIALS } from "@/lib/socials";
import { useT } from "@/lib/i18n";
import "@/components/envoi/contato.css";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: "Contato | Floratta Floricultura" },
      { name: "description", content: "Fale com a Floratta Floricultura: WhatsApp, endereço e horário de atendimento em Cabo Frio - RJ, além das nossas redes sociais." },
      { property: "og:title", content: "Contato | Floratta Floricultura" },
      { property: "og:description", content: "Escreva a sua carta. Atendimento por WhatsApp em Cabo Frio - RJ." },
    ],
  }),
  component: Contato,
});

const FAQ: FaqItem[] = [
  { q: "Qual o horário de atendimento?", a: "Estamos abertos até às 17h00. Mensagens enviadas fora do horário são respondidas assim que possível." },
  { q: "Onde fica a loja?", a: "Rua Rui Barbosa, 693, Centro, Cabo Frio - RJ. Toque no endereço para abrir no mapa." },
  { q: "Posso fazer meu pedido pelo WhatsApp?", a: "Pode, sim. Chame a Floratta pelo WhatsApp e conte o que você precisa. Também é possível comprar direto pelo site." },
  { q: "Como acompanho meu pedido?", a: "Entre na sua conta e abra “Meus pedidos” para ver o andamento." },
  { q: "Quais são as formas de pagamento?", a: "No site, o pagamento é feito com Pix, cartão de crédito ou débito. Quando disponível, o checkout também mostra pagamento na entrega." },
];

function Contato() {
  const t = useT();
  const [nome, setNome] = useState("");
  const [msg, setMsg] = useState("");
  const wa = (x: string) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(x)}`;
  const send = (e: React.FormEvent) => { e.preventDefault(); window.open(wa(`Olá, Floratta! Meu nome é ${nome}. ${msg}`), "_blank", "noopener"); };
  const rows = [
    { k: "WhatsApp", v: STORE.phone, href: wa("Olá, Floratta!"), Icon: Phone },
    { k: "Endereço", v: STORE.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE.address)}`, Icon: MapPin },
    { k: "Horário", v: t(STORE.hours), href: undefined, Icon: Clock },
  ];
  return (
    <PageLayout>
      <main className="pg">
        <section className="pg-hero sm" style={{ background: "#dde2d6", ["--ac" as string]: "#6f8470" }}>
          <PetalCanvas palette={CHAPTERS[4]!.petals} ribbon="#6f8470" />
          <div className="pg-in">
            <div>
              <h1 className="pg-h">{t("Fale com")}<em>{t("a gente.")}</em></h1>
              <p className="pg-lead">{t(STORE.about.replace(/\s*💐/, ""))}</p>
              <div className="pg-btns"><a className="pg-pill" target="_blank" rel="noopener noreferrer" href={wa("Olá, Floratta! Gostaria de fazer um pedido.")}>{t("Chamar no WhatsApp")}</a></div>
            </div>
          </div>
        </section>

        <section className="pg-sec ct-main">
          <div className="ct-list" data-rv>
            <span className="ea-mono" style={{ opacity: 0.6 }}>{t("Atendimento")}</span>
            <h2>{t("Estamos")} <em>{t("pertinho.")}</em></h2>
            <ul>
              {rows.map(({ k, v, href, Icon }) => {
                const inner = (<>
                  <span className="ct-ic"><Icon size={20} strokeWidth={1.4} /></span>
                  <span className="ct-tx"><small className="ea-mono">{t(k)}</small><strong>{v}</strong></span>
                  {href && <ArrowUpRight className="ct-ar" size={22} strokeWidth={1.4} />}
                </>);
                return <li key={k}>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{inner}</a> : <div>{inner}</div>}</li>;
              })}
            </ul>
          </div>

          <form className="ct-card" onSubmit={send} data-rv style={{ transitionDelay: "100ms" }}>
            <div className="ct-card-bg" aria-hidden><PetalCanvas palette={CHAPTERS[0]!.petals} /></div>
            <h2>{t("Escreva a sua")} <em>{t("carta.")}</em></h2>
            <p>{t("Conte o que você precisa: ocasião, data, recado para o cartão. A mensagem abre no seu WhatsApp.")}</p>
            <label>{t("Seu nome")}<input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder={t("Como podemos te chamar?")} /></label>
            <label>{t("Mensagem")}<textarea required rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("Escreva aqui…")} /></label>
            <button type="submit">{t("Enviar pelo WhatsApp")} →</button>
          </form>
        </section>

        <section className="pg-sec">
          <div data-rv><span className="ea-mono" style={{ opacity: 0.6 }}>{t("Redes sociais")}</span><h2>{t("Acompanhe a")} <em>Floratta.</em></h2><p className="pg-sub">{t("Novidades, buquês do dia e bastidores do ateliê.")}</p></div>
          <div className="ct-soc">
            {SOCIALS.map((s, i) => (
              <a key={s.k} href={s.url} target="_blank" rel="noopener noreferrer" className={`ct-sc ${s.k}`} data-rv style={{ transitionDelay: `${i * 90}ms` }}>
                <span className="ct-sc-ic"><SocialIcon k={s.k} size={26} /></span>
                <span className="ct-sc-w" aria-hidden><SocialIcon k={s.k} size={190} /></span>
                <strong>{s.name}</strong>
                <small>@{s.handle}</small>
                <em>{t("Seguir")} <ArrowUpRight size={16} /></em>
              </a>
            ))}
          </div>
        </section>
        <div className="pg-end" />
        <Faq items={FAQ} />
      </main>
    </PageLayout>
  );
}
