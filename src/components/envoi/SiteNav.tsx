import { Link } from "@tanstack/react-router";
import { ShoppingBag, X, Minus, Plus } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useT } from "@/lib/i18n";
import { brl } from "@/lib/store";
import "./sitenav.css";

/* estado global simples: a gaveta do carrinho abre de qualquer cabeçalho */
let open = false;
const subs = new Set<() => void>();
const setOpen = (v: boolean) => { open = v; subs.forEach((f) => f()); };
export const openCart = () => setOpen(true);
const useOpen = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => open, () => false);

/** Links do cabeçalho: Início · Produtos · Contato · Entrar/Criar · carrinho */
export function NavLinks() {
  const t = useT();
  const { user } = useAuth();
  const { count } = useCart();
  return (
    <>
      <Link to="/" activeOptions={{ exact: true }}>{t("Início")}</Link>
      <Link to="/produtos">{t("Produtos")}</Link>
      <Link to="/eventos">{t("Eventos")}</Link>
      <Link to="/contato">{t("Contato")}</Link>
      <Link to={user ? "/conta" : "/auth"}>{user ? t("Minha conta") : <>{t("Entrar")}<span className="sc-lg"> / {t("Criar")}</span></>}</Link>
      <button type="button" className="sc-btn" aria-label={`${t("Abrir carrinho")}${count ? ` (${count})` : ""}`} onClick={openCart}>
        <ShoppingBag size={19} strokeWidth={1.6} />
        {count > 0 && <b>{count}</b>}
      </button>
      <CartDrawer />
    </>
  );
}

function CartDrawer() {
  const t = useT();
  const isOpen = useOpen();
  const { items, setQty, total, count } = useCart();
  useEffect(() => {
    if (!isOpen) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = prev; };
  }, [isOpen]);
  if (!isOpen || typeof document === "undefined") return null;
  return createPortal(
    <div className="sc-ov" onClick={() => setOpen(false)}>
      <aside className="sc-panel" role="dialog" aria-label={t("Carrinho")} onClick={(e) => e.stopPropagation()}>
        <header>
          <h3>{t("Seu carrinho")}{count > 0 && <small>{count} {count === 1 ? t("item") : t("itens")}</small>}</h3>
          <button aria-label={t("Fechar")} onClick={() => setOpen(false)}><X size={18} /></button>
        </header>
        {items.length === 0 ? (
          <div className="sc-empty">
            <ShoppingBag size={34} strokeWidth={1.2} />
            <p>{t("Seu carrinho está vazio.")}</p>
            <Link to="/produtos" className="sc-cta" onClick={() => setOpen(false)}>{t("Ver produtos")}</Link>
          </div>
        ) : (
          <>
            <ul className="sc-list">
              {items.map((i) => (
                <li key={i.id}>
                  <div className="sc-img">{i.image_url && <img src={i.image_url} alt="" />}</div>
                  <div className="sc-info">
                    <p>{i.name}</p>
                    <span>{brl(i.price * i.qty)}</span>
                    <div className="sc-qty">
                      <button aria-label={t("Diminuir")} onClick={() => setQty(i.id, i.qty - 1)}><Minus size={14} /></button>
                      <em>{i.qty}</em>
                      <button aria-label={t("Aumentar")} onClick={() => setQty(i.id, i.qty + 1)}><Plus size={14} /></button>
                      <button className="sc-rm" onClick={() => setQty(i.id, 0)}>{t("Remover")}</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer>
              <div className="sc-sub"><span>{t("Subtotal")}</span><b>{brl(total)}</b></div>
              <p>{t("Frete calculado pelo CEP ao finalizar.")}</p>
              <Link to="/checkout" className="sc-cta" onClick={() => setOpen(false)}>{t("Finalizar pedido")}</Link>
              <Link to="/produtos" className="sc-more" onClick={() => setOpen(false)}>{t("Continuar comprando")}</Link>
            </footer>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
