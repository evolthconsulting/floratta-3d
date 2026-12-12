import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, inputCls, btnPrimary } from "@/components/store/PageShell";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha | Floratta Floricultura" },
      { name: "description", content: "Defina uma nova senha para sua conta Floratta." },
      { property: "og:title", content: "Nova senha | Floratta" },
      { property: "og:description", content: "Defina uma nova senha." },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  return (
    <PageShell title="Definir nova senha">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase.auth.updateUser({ password });
          if (error) { toast.error(error.message); return; }
          toast.success("Senha atualizada!");
          navigate({ to: "/" });
        }}
      >
        <input className={inputCls} type="password" minLength={6} required placeholder="Nova senha" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className={`${btnPrimary} w-full`}>Salvar</button>
      </form>
    </PageShell>
  );
}
