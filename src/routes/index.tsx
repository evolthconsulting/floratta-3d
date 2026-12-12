import { createFileRoute } from "@tanstack/react-router";
import { Envoi } from "@/components/envoi/Envoi";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Floratta Floricultura | Flores em Cabo Frio - RJ" },
      { name: "description", content: "Cada buquê é uma carta. Flores com entrega em Cabo Frio - RJ." },
      { property: "og:title", content: "Floratta Floricultura | Flores em Cabo Frio" },
      { property: "og:description", content: "Cada buquê é uma carta. Flores com entrega em Cabo Frio." },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=JetBrains+Mono:wght@400&family=Newsreader:ital,opsz,wght@0,6..72,300;1,6..72,300&display=swap" },
    ],
  }),
  component: Envoi,
});
