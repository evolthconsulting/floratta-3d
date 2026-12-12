import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { PageLayout } from "@/components/envoi/PageLayout";
import { PetalCanvas } from "@/components/envoi/PetalCanvas";
import { CHAPTERS } from "@/components/envoi/Envoi";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar ou cadastrar | Floratta Floricultura" },
      { name: "description", content: "Entre na sua conta Floratta para fazer e acompanhar pedidos." },
      { property: "og:title", content: "Entrar | Floratta Floricultura" },
      { property: "og:description", content: "Acesse sua conta Floratta." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const t = useT();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate({ to: "/" });
  }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        toast.success(t("Enviamos um link de confirmação para o seu e-mail."));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success(t("Enviamos um link para redefinir sua senha."));
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) toast.error(r.error.message);
  };

  const [show, setShow] = useState(false);
  const title = t(mode === "in" ? "Entrar" : mode === "up" ? "Criar conta" : "Recuperar senha");
  const sub = t(mode === "in" ? "Acesse sua conta para fazer e acompanhar pedidos." : mode === "up" ? "Cadastre-se para pedir mais rápido e acompanhar suas entregas." : "Informe seu e-mail e enviaremos um link para redefinir a senha.");
  return (
    <PageLayout>
      <main className="pg au">
        <section className="au-art">
          <PetalCanvas palette={CHAPTERS[0]!.petals} ribbon="#e9788d" />
          <img src="/images/cut-buque.png" alt="" />
          <q>{t("Cada buquê é")} <em>{t("uma carta.")}</em></q>
          <p>Floratta Floricultura · Cabo Frio - RJ</p>
        </section>
        <section className="au-form">
          <div className="au-box">
            {mode !== "forgot" && (
              <div className="au-tabs" role="tablist">
                <button type="button" aria-pressed={mode === "in"} onClick={() => setMode("in")}>{t("Entrar")}</button>
                <button type="button" aria-pressed={mode === "up"} onClick={() => setMode("up")}>{t("Criar conta")}</button>
              </div>
            )}
            <h1>{title}</h1>
            <p>{sub}</p>
            <form onSubmit={submit}>
              <div className="au-field"><input type="email" required placeholder={t("E-mail")} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              {mode !== "forgot" && (
                <div className="au-field">
                  <input type={show ? "text" : "password"} required minLength={6} placeholder={t("Senha")} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button type="button" className="au-eye" onClick={() => setShow(!show)}>{show ? t("OCULTAR") : t("MOSTRAR")}</button>
                </div>
              )}
              <button disabled={busy} className="pg-pill">{t(mode === "in" ? "Entrar" : mode === "up" ? "Cadastrar" : "Enviar link")}</button>
            </form>
            {mode !== "forgot" && (<>
              <div className="au-sep">{t("OU")}</div>
              <button type="button" onClick={google} className="pg-pill ghost" style={{ width: "100%", justifyContent: "center" }}>{t("Continuar com Google")}</button>
            </>)}
            {mode === "in" && <button type="button" className="au-link" onClick={() => setMode("forgot")}>{t("Esqueci minha senha")}</button>}
            {mode === "forgot" && <button type="button" className="au-link" onClick={() => setMode("in")}>{t("Voltar para entrar")}</button>}
          </div>
        </section>
      </main>
    </PageLayout>
  );
}
