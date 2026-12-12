import { useState } from "react";
import { STORE } from "@/lib/store";
import { useT } from "@/lib/i18n";
import "./faq.css";

export type FaqItem = { q: string; a: string };

/** Perguntas frequentes: título fixo à esquerda e lista expansível à direita. */
export function Faq({ items }: { items: FaqItem[] }) {
  const t = useT();
  const [open, setOpen] = useState(0);
  return (
    <section className="fq" aria-labelledby="fq-title">
      <div className="fq-in">
        <div className="fq-head">
          <span className="ea-mono">{t("Dúvidas")}</span>
          <h2 id="fq-title" className="ea-serif">{t("Perguntas")} <em>{t("frequentes.")}</em></h2>
          <p>{t("Não encontrou o que procurava? Fale com a gente, respondemos com carinho.")}</p>
          <a className="fq-cta" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent("Olá, Floratta! Tenho uma dúvida.")}`}>{t("Falar no WhatsApp")}</a>
        </div>
        <ul className="fq-list">
          {items.map((it, i) => {
            const on = open === i;
            return (
              <li key={it.q} className={on ? "on" : ""}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                  <span className="fq-q">{t(it.q)}</span>
                  <i aria-hidden><b /><b /></i>
                </button>
                <div className="fq-a" role="region"><div><p>{t(it.a)}</p></div></div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
