import { Link } from "@tanstack/react-router";
import { Home, Store, ClipboardList, User, Settings } from "lucide-react";
import { useAuth } from "@/lib/auth";

const itemCls =
  "flex items-center gap-2.5 rounded-md px-4 py-2.5 text-base font-semibold text-brand-band-foreground transition-colors hover:bg-card/20";
const activeCls = "bg-card/25";

export function StoreNav() {
  const { user, isAdmin } = useAuth();
  const items = [
    { to: "/", label: "Início", icon: Home },
    { to: "/loja", label: "Loja", icon: Store },
    { to: "/pedidos", label: "Pedidos", icon: ClipboardList },
    ...(isAdmin ? [{ to: "/admin", label: "Painel", icon: Settings }] : []),
    { to: user ? "/conta" : "/auth", label: user ? "Minha conta" : "Entrar/Cadastrar", icon: User },
  ] as const;

  return (
    <>
      {/* Desktop: inside the pink band */}
      <nav className="hidden h-[76px] items-center justify-center gap-6 md:flex lg:gap-16">
        {items.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={itemCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </nav>
      {/* Mobile: bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-card md:hidden" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "text-primary" }}
            activeOptions={{ exact: true }}
          >
            <Icon className="h-5 w-5" strokeWidth={1.75} />
            <span className="truncate">{label.split("/")[0]}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

export function PinkBand({ children }: { children?: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[204px] bg-brand-band md:h-[204px]" />
      <div className="relative">
        <StoreNav />
        {children}
      </div>
    </div>
  );
}
