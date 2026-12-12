import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { NavLinks } from "@/components/envoi/SiteNav";
import { BrandLogo } from "@/components/envoi/BrandLogo";
import { StoreFooter } from "./StoreFooter";
import { useT } from "@/lib/i18n";
import "@/components/envoi/app.css";

export function useEnvoiTheme() {
  useEffect(() => {
    document.documentElement.classList.add("ea-theme");
    return () => document.documentElement.classList.remove("ea-theme");
  }, []);
}

export function EnvoiHeader() {
  return (
    <header className="ea-head">
      <BrandLogo variant="header" />
      <nav className="ea-nav"><NavLinks /></nav>
    </header>
  );
}

export function PageShell({ title, children, wide, eyebrow }: { title: string; children: ReactNode; wide?: boolean; eyebrow?: string }) {
  useEnvoiTheme();
  const t = useT();
  return (
    <div className="ea">
      <EnvoiHeader />
      <main className="ea-main" style={{ maxWidth: wide ? 1280 : 820 }}>
        <div className="ea-eyebrow ea-mono"><span>Floratta</span><i /><span>{t(eyebrow ?? (wide ? "Painel" : "Sua área"))}</span></div>
        <h1 className="ea-title ea-serif">{t(title)}</h1>
        <div className="ea-card">{children}</div>
      </main>
      <div className="flex-1" />
      <StoreFooter />
    </div>
  );
}

export const inputCls =
  "h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm outline-none transition focus:border-foreground focus:ring-2 focus:ring-ring/30";
export const btnPrimary =
  "inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-[13px] font-medium tracking-wide text-primary-foreground transition hover:opacity-85 disabled:opacity-50";
export const btnOutline =
  "inline-flex h-11 items-center justify-center rounded-full border border-foreground/30 px-6 text-[13px] font-medium tracking-wide transition-colors hover:bg-foreground/5 disabled:opacity-50";
