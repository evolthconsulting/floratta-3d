import { useEffect, useRef } from "react";
import { createPetals, type PetalEngine } from "./petals";

/** Pétalas + fita de seda em canvas, para os "heros" das páginas internas. */
export function PetalCanvas({ palette, ribbon, className }: { palette: string[]; ribbon?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let engine: PetalEngine | null = null;
    try { engine = createPetals(cv); } catch { return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = 0, nextStorm = 0.3, dir: 1 | -1 = 1;
    // o canvas é dimensionado pelo contêiner: usa ResizeObserver
    const ro = new ResizeObserver(() => {
      const r = cv.parentElement!.getBoundingClientRect();
      engine!.resizeTo?.(r.width, r.height);
    });
    ro.observe(cv.parentElement!);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = (performance.now() - t0) / 1000;
      if (!reduce && t > nextStorm) { engine!.storm(0.9, palette, dir); dir = dir === 1 ? -1 : 1; nextStorm = t + 4.2; }
      const cyc = t % 13, p = ribbon && !reduce ? cyc / 8 : -1;
      engine!.frame({ ribbon: { p: p > 0 && p < 1 ? p : -1, color: ribbon ?? "#9b1b30" }, sm: 0, vel: 0, ring: 0, roseScale: 0, roseOpacity: 0, roseSpin: 0, palette, t });
    };
    raf = requestAnimationFrame(loop);
    const click = () => engine?.storm(1.3, palette, Math.random() > 0.5 ? 1 : -1);
    cv.parentElement!.addEventListener("click", click);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); cv.parentElement?.removeEventListener("click", click); engine?.dispose(); };
  }, [palette.join(","), ribbon]); // eslint-disable-line
  return <canvas ref={ref} className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
