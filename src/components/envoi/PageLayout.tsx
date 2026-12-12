import { useEffect, type ReactNode } from "react";
import { EnvoiHeader, useEnvoiTheme } from "@/components/store/PageShell";
import { StoreFooter } from "@/components/store/StoreFooter";
import "./pages.css";

/** Revela blocos com data-rv ao entrar na tela. */
export function useReveal(dep?: unknown) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-rv]"));
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [dep]);
}

export function PageLayout({ children }: { children: ReactNode }) {
  useEnvoiTheme();
  useReveal();
  return (
    <div className="ea">
      <EnvoiHeader />
      {children}
      <div className="flex-1" />
      <StoreFooter />
    </div>
  );
}
