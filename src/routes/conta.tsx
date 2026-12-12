import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { PageShell, btnOutline, btnPrimary } from "@/components/store/PageShell";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta | Floratta Floricultura" },
      { name: "description", content: "Gerencie sua conta na Floratta Floricultura." },
      { property: "og:title", content: "Minha conta | Floratta" },
      { property: "og:description", content: "Sua conta Floratta." },
    ],
  }),
  component: Conta,
});

function Conta() {
  const { user, isAdmin, loading } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (
    <PageShell title="Minha conta">
      {loading ? null : !user ? (
        <Link to="/auth" className={btnPrimary}>Entrar</Link>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Conectado como <strong className="text-foreground">{user.email}</strong></p>
          <div className="flex flex-wrap gap-2">
            <Link to="/pedidos" className={btnOutline}>Meus pedidos</Link>
            {isAdmin && <Link to="/admin" className={btnPrimary}>Painel administrativo</Link>}
            <button
              className={btnOutline}
              onClick={async () => {
                await qc.cancelQueries();
                await supabase.auth.signOut();
                navigate({ to: "/auth", replace: true });
              }}
            >
              Sair
            </button>
          </div>
        </div>
      )}
    </PageShell>
  );
}
