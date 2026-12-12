import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DICT } from "./i18n-dict";

export type Lang = "pt" | "en" | "es";
const KEY = "floratta-lang";
let lang: Lang = "pt";
const subs = new Set<() => void>();
if (typeof window !== "undefined") {
  try { const s = localStorage.getItem(KEY); if (s === "en" || s === "es" || s === "pt") lang = s; } catch { /* ignore */ }
}
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export function setLang(l: Lang) {
  lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
export const useLang = (): Lang => useSyncExternalStore(sub, () => lang, () => "pt");

/** t("Texto em português") devolve a tradução no idioma escolhido (ou o próprio texto, se não houver). {x} é substituído por vars. */
export function useT() {
  const l = useLang();
  useEffect(() => { document.documentElement.lang = l === "pt" ? "pt-BR" : l; }, [l]);
  return useCallback(
    (s: string, vars?: Record<string, string | number>) => {
      let out = l === "pt" ? s : (DICT[s]?.[l] ?? s);
      if (vars) for (const k of Object.keys(vars)) out = out.split(`{${k}}`).join(String(vars[k]));
      return out;
    },
    [l],
  );
}
