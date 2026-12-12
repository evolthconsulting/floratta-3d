import { Link } from "@tanstack/react-router";
import { ArrowUp, Clock, MapPin, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { STORE } from "@/lib/store";
import { SOCIALS } from "@/lib/socials";
import { useAuth } from "@/lib/auth";
import { setLang, useLang, useT, type Lang } from "@/lib/i18n";
import { BrandLogo } from "./BrandLogo";
import { SocialIcon, WhatsIcon } from "./SocialIcons";
import "./footer.css";

const LANGS: Lang[] = ["pt", "en", "es"];

export function SiteFooter() {
  const { user } = useAuth();
  const t = useT();
  const lang = useLang();
  const [top, setTop] = useState(false);
  useEffect(() => {
    const f = () => setTop(window.scrollY > 500);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const wa = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent("Olá, Floratta!")}`;
  return (
    <footer className="sf">
      <div className="sf-in">
        <div className="sf-brand">
          <BrandLogo variant="footer" />
          <div className="sf-soc">
            {SOCIALS.map((s) => (
              <a key={s.k} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name}><SocialIcon k={s.k} /></a>
            ))}
            <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsIcon /></a>
          </div>
        </div>

        <nav className="sf-col" aria-label={t("Navegue")}>
          <h4>{t("Navegue")}</h4>
          <Link to="/">{t("Início")}</Link>
          <Link to="/produtos">{t("Produtos")}</Link>
          <Link to="/eventos">{t("Eventos")}</Link>
          <Link to="/contato">{t("Contato")}</Link>
          <Link to={user ? "/pedidos" : "/auth"}>{user ? t("Meus pedidos") : t("Entrar / Criar conta")}</Link>
        </nav>

        <div className="sf-col">
          <h4>{t("Contato")}</h4>
          <a className="sf-row" href={wa} target="_blank" rel="noopener noreferrer">
            <i><Phone size={16} strokeWidth={1.5} /></i><span><small>WhatsApp</small>{STORE.phone}</span>
          </a>
          <a className="sf-row" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE.address)}`} target="_blank" rel="noopener noreferrer">
            <i><MapPin size={16} strokeWidth={1.5} /></i><span><small>{t("Endereço")}</small>{STORE.address}</span>
          </a>
          <div className="sf-row">
            <i><Clock size={16} strokeWidth={1.5} /></i><span><small>{t("Horário")}</small>{t(STORE.hours)}</span>
          </div>
        </div>
      </div>

      <div className="sf-base">
        <p className="sf-note">{t("As imagens são ilustrativas. Valores, prazos de entrega e disponibilidade são confirmados no atendimento e podem variar conforme a data e a região.")}</p>
        <div className="sf-copy">
          <span>© {new Date().getFullYear()} {STORE.name}. {t("Todos os direitos reservados.")} · CNPJ {STORE.cnpj}</span>
          <div className="sf-lang" role="group" aria-label={t("Idioma")}>
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </div>

      <button type="button" className={`sf-top${top ? " on" : ""}`} aria-label={t("Voltar ao topo")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
        <ArrowUp size={20} strokeWidth={1.8} />
      </button>
    </footer>
  );
}
