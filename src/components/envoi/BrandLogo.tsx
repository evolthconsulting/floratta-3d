import { Link } from "@tanstack/react-router";

/** Logo da Floratta que leva ao Início.
 *  header: horizontal escura (fundos claros) · auto: troca escura/clara conforme o fundo da cena · footer: vertical clara (fundo escuro). */
export function BrandLogo({ variant }: { variant: "header" | "auto" | "footer" }) {
  if (variant === "footer")
    return (
      <Link to="/" className="bl bl-footer" aria-label="Floratta - página inicial">
        <img src="/images/logo-vertical-claro.png" alt="Floratta" width={420} height={552} />
      </Link>
    );
  if (variant === "auto")
    return (
      <Link to="/" className="bl bl-h bl-auto" aria-label="Floratta - página inicial">
        <img className="d" src="/images/logo-horizontal.png" alt="Floratta" width={720} height={228} />
        <img className="l" src="/images/logo-horizontal-claro.png" alt="" aria-hidden width={720} height={228} />
      </Link>
    );
  return (
    <Link to="/" className="bl bl-h" aria-label="Floratta - página inicial">
      <img src="/images/logo-horizontal.png" alt="Floratta" width={720} height={228} />
    </Link>
  );
}
