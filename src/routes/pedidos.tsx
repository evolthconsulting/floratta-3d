import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { brl, STORE } from "@/lib/store";
import { formatWhen, PAYMENT_STATUS, whatsappMessage, whatsappUrl } from "@/lib/order-rules";
import { useStoreSettings, DEFAULT_SETTINGS } from "@/lib/settings";
import { createMpCheckout, syncMpPayment } from "@/lib/payments.functions";
import { PageShell, btnPrimary, btnOutline } from "@/components/store/PageShell";

export const Route = createFileRoute("/pedidos")({
  head: () => ({
    meta: [
      { title: "Meus pedidos | Floratta Floricultura" },
      { name: "description", content: "Acompanhe os seus pedidos na Floratta Floricultura." },
      { property: "og:title", content: "Meus pedidos | Floratta" },
      { property: "og:description", content: "Acompanhe seus pedidos." },
    ],
  }),
  component: Pedidos,
});

type OrderItem = { name: string; qty: number; price: number };

function Pedidos() {
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const { data: settingsData } = useStoreSettings();
  const settings = settingsData ?? DEFAULT_SETTINGS;
  const startCheckout = useServerFn(createMpCheckout);
  const sync = useServerFn(syncMpPayment);
  const [paying, setPaying] = useState<string | null>(null);
  const synced = useRef(false);
  const { data } = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // When the customer comes back from Mercado Pago, confirm the payment right away.
  useEffect(() => {
    if (!data || synced.current) return;
    synced.current = true;
    const recent = Date.now() - 3 * 86400_000;
    const pending = data.filter((o) => o.payment_method === "online" && o.payment_status !== "aprovado" && new Date(o.created_at).getTime() > recent);
    if (!pending.length) return;
    Promise.allSettled(pending.slice(0, 5).map((o) => sync({ data: { orderId: o.id } }))).then(() =>
      qc.invalidateQueries({ queryKey: ["my-orders", user?.id] }),
    );
  }, [data, sync, qc, user?.id]);

  const pay = async (orderId: string) => {
    const inFrame = window.self !== window.top;
    const tab = inFrame ? window.open("", "_blank") : null;
    setPaying(orderId);
    try {
      const { url } = await startCheckout({ data: { orderId, origin: window.location.origin } });
      if (tab) tab.location.href = url; else window.location.assign(url);
    } catch (e) {
      tab?.close();
      toast.error(e instanceof Error ? e.message : "Não foi possível abrir o pagamento.");
    }
    setPaying(null);
  };

  return (
    <PageShell title="Pedidos">
      {loading ? null : !user ? (
        <div className="space-y-3"><p className="text-muted-foreground">Entre para ver seus pedidos.</p><Link to="/auth" className={btnPrimary}>Entrar</Link></div>
      ) : !data?.length ? (
        <p className="text-muted-foreground">Você ainda não fez pedidos.</p>
      ) : (
        <ul className="space-y-3">
          {data.map((o) => {
            const online = o.payment_method === "online";
            const paid = o.payment_status === "aprovado";
            return (
              <li key={o.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-semibold">{new Date(o.created_at).toLocaleString("pt-BR")}</span>
                  <span className="flex gap-2">
                    {online && (
                      <span className={`rounded px-2 py-0.5 text-xs font-semibold ${paid ? "bg-accent text-primary" : "border border-destructive/40 text-destructive"}`}>
                        {PAYMENT_STATUS[o.payment_status] ?? o.payment_status}
                      </span>
                    )}
                    <span className="rounded bg-accent px-2 py-0.5 text-xs font-semibold capitalize text-primary">{o.status}</span>
                  </span>
                </div>
                {o.order_mode === "agendado" && o.scheduled_for && (
                  <p className="mt-1 text-sm text-muted-foreground">Agendado para {formatWhen(o.scheduled_for)}</p>
                )}
                <ul className="mt-2 text-sm text-muted-foreground">
                  {(o.items as OrderItem[]).map((i, k) => <li key={k}>{i.qty}x {i.name}</li>)}
                </ul>
                {o.delivery_type === "entrega" && Number(o.shipping_fee) > 0 && (
                  <p className="mt-2 text-right text-sm text-muted-foreground">Frete: {brl(Number(o.shipping_fee))}</p>
                )}
                <p className="mt-1 text-right font-semibold">{brl(Number(o.total))}</p>
                {online && !paid && o.status !== "cancelado" && (
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    <p className="text-xs text-muted-foreground">O pedido só é confirmado após o pagamento.</p>
                    <button className={`${btnPrimary} h-9 px-4`} disabled={paying === o.id} onClick={() => pay(o.id)}>
                      {paying === o.id ? "Abrindo..." : "Pagar agora"}
                    </button>
                  </div>
                )}
                {online && paid && settings.whatsapp_orders && (
                  <div className="mt-3 flex justify-end">
                    <a
                      className={`${btnOutline} h-9 px-4`}
                      target="_blank"
                      rel="noreferrer"
                      href={whatsappUrl(STORE.whatsapp, whatsappMessage({
                        ...o,
                        items: o.items as OrderItem[],
                        subtotal: Number(o.subtotal ?? 0),
                        shipping_fee: Number(o.shipping_fee),
                        total: Number(o.total),
                      }))}
                    >
                      Enviar resumo pelo WhatsApp
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
