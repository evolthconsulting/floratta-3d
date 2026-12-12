import { createFileRoute } from "@tanstack/react-router";
import { ProductsScene } from "@/components/envoi/ProductsPage";

export const Route = createFileRoute("/produtos")({
  head: () => ({
    meta: [
      { title: "Cartas e buquês | Floratta Floricultura" },
      { name: "description", content: "Escolha seu buquê, cesta, orquídea ou cartão. Flores com entrega em Cabo Frio - RJ." },
      { property: "og:title", content: "Cartas e buquês | Floratta" },
      { property: "og:description", content: "Cada buquê é uma carta. Escolha o seu." },
    ],
  }),
  component: Produtos,
});

function Produtos() {
  const hash = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  return <ProductsScene jump={hash || undefined} />;
}
