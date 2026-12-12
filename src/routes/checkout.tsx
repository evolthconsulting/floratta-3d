import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Truck, Loader2, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { brl, STORE } from "@/lib/store";
import { formatCep, lookupCep, matchZone, onlyDigits, shippingZonesQuery } from "@/lib/shipping";
import { useStoreSettings, DEFAULT_SETTINGS } from "@/lib/settings";
import {
  availableModes, availablePayments, PAYMENT, formatCpf, formatDay, isValidCpf, scheduleDays, scheduleSlots, slotDate, slotLabel,
  whatsappMessage, whatsappUrl, type OrderMode,
} from "@/lib/order-rules";
import { createMpCheckout } from "@/lib/payments.functions";
import { PageShell, inputCls, btnPrimary } from "@/components/store/PageShell";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar pedido | Floratta Floricultura" },
      { name: "description", content: "Revise sua sacola, calcule o frete e finalize o pedido na Floratta." },
      { property: "og:title", content: "Finalizar pedido | Floratta" },
      { property: "og:description", content: "Finalize seu pedido." },
    ],
  }),
  component: Checkout,
});

function Checkout() {
  const { user, loading } = useAuth();
  const { items, total, setQty, clear } = useCart();
  const navigate = useNavigate();
  const { data: zones } = useQuery(shippingZonesQuery);
  const { data: settingsData } = useStoreSettings();
  const settings = settingsData ?? DEFAULT_SETTINGS;
  const modes = availableModes(settings);
  const payments = availablePayments(settings);
  const startCheckout = useServerFn(createMpCheckout);
  const [f, setF] = useState({
    name: "", phone: "", delivery: "entrega", cep: "", street: "", number: "", complement: "",
    neighborhood: "", city: "", notes: "", payment: "online",
    reference: "", quadra: "", lote: "", cpf: "", day: "", hour: "",
  });
  const [mode, setMode] = useState<OrderMode | null>(null);
  const [days, setDays] = useState<string[]>([]);
  useEffect(() => setDays(scheduleDays()), []);
  const activeMode: OrderMode | null = mode && modes.includes(mode) ? mode : modes[0] ?? null;
  const slots = f.day ? scheduleSlots(f.day) : [];
  const [cepBusy, setCepBusy] = useState(false);
  const [cepMsg, setCepMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const payment = payments.includes(f.payment) ? f.payment : "online";
  const payOnline = payment === "online";
  const isDelivery = f.delivery === "entrega";
  const cepDigits = onlyDigits(f.cep);
  const zone = isDelivery && zones ? matchZone(zones, f.cep, f.neighborhood) : null;
  const canQuote = cepDigits.length === 8 || f.neighborhood.trim().length > 0;
  const fee = isDelivery ? (zone?.price ?? 0) : 0;
  const grand = total + fee;

  const onCep = async (value: string) => {
    const formatted = formatCep(value);
    setF((s) => ({ ...s, cep: formatted }));
    setCepMsg("");
    if (onlyDigits(formatted).length !== 8) return;
    setCepBusy(true);
    const addr = await lookupCep(formatted);
    setCepBusy(false);
    if (!addr) { setCepMsg("CEP não encontrado. Preencha o endereço manualmente."); return; }
    setF((s) => ({
      ...s,
      street: addr.street || s.street,
      neighborhood: addr.neighborhood || s.neighborhood,
      city: addr.city ? `${addr.city} - ${addr.state}` : s.city,
    }));
  };

  if (!items.length) {
    return <PageShell title="Finalizar pedido"><p className="text-muted-foreground">Sua sacola está vazia.</p><Link to="/produtos" className={`${btnPrimary} mt-4`}>Ver produtos</Link></PageShell>;
  }

  return (
    <PageShell title="Finalizar pedido">
      <ul className="divide-y rounded-lg border">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 p-3 text-sm">
            {i.image_url && <img src={i.image_url} alt="" className="h-12 w-12 rounded object-cover" />}
            <span className="min-w-0 flex-1 truncate font-medium">{i.name}</span>
            <input type="number" min={0} value={i.qty} onChange={(e) => setQty(i.id, Number(e.target.value))} className="h-9 w-16 rounded-md border px-2" />
            <span className="w-24 text-right font-semibold">{brl(i.price * i.qty)}</span>
          </li>
        ))}
        <li className="flex justify-between p-3 text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-semibold">{brl(total)}</span></li>
        <li className="flex justify-between p-3 text-sm">
          <span className="text-muted-foreground">Frete{zone ? ` · ${zone.name}` : ""}</span>
          <span className="font-semibold">
            {!isDelivery ? "Grátis (retirada)" : zone ? (zone.price > 0 ? brl(zone.price) : "Grátis") : "Informe o CEP"}
          </span>
        </li>
        <li className="flex justify-between p-3 font-bold"><span>Total</span><span>{brl(grand)}</span></li>
      </ul>

      {loading ? null : !user ? (
        <div className="mt-6 space-y-3"><p className="text-muted-foreground">Entre na sua conta para concluir o pedido.</p><Link to="/auth" className={btnPrimary}>Entrar/Cadastrar</Link></div>
      ) : (
        <form
          className="mt-6 grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (isDelivery && !zone) { toast.error("Ainda não entregamos neste endereço."); return; }
            if (!activeMode) { toast.error("No momento não há modalidades de pedido disponíveis."); return; }
            if (activeMode === "agendado" && (!f.day || !f.hour)) { toast.error("Escolha a data e o horário do pedido."); return; }
            if (settings.cpf_field && f.cpf && !isValidCpf(f.cpf)) { toast.error("CPF inválido."); return; }
            // Inside the editor preview the payment page can't load in the frame, so open it in a new tab (must happen before any await).
            const inFrame = payOnline && window.self !== window.top;
            const payTab = inFrame ? window.open("", "_blank") : null;
            setBusy(true);
            const address = isDelivery
              ? `${f.street}, ${f.number}${f.complement ? ` - ${f.complement}` : ""} - ${f.neighborhood}, ${f.city} - CEP ${f.cep}`
              : null;
            const { data: order, error } = await supabase.from("orders").insert({
              user_id: user.id,
              customer_name: f.name,
              phone: f.phone,
              delivery_type: f.delivery,
              address,
              cep: isDelivery ? cepDigits : null,
              neighborhood: isDelivery ? f.neighborhood : null,
              notes: f.notes || null,
              payment_method: payment,
              items: items.map((i) => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
              total: grand,
              order_mode: activeMode,
              scheduled_for: activeMode === "agendado" ? slotDate(f.day, Number(f.hour)).toISOString() : null,
              cpf: settings.cpf_field && f.cpf ? onlyDigits(f.cpf) : null,
              reference_point: isDelivery ? f.reference.trim() || null : null,
              quadra: isDelivery && settings.quadra_lote_fields ? f.quadra.trim() || null : null,
              lote: isDelivery && settings.quadra_lote_fields ? f.lote.trim() || null : null,
            }).select().single();
            if (error) { setBusy(false); payTab?.close(); toast.error(error.message); return; }
            clear();
            if (payOnline) {
              try {
                const { url } = await startCheckout({ data: { orderId: order.id, origin: window.location.origin } });
                if (payTab) { payTab.location.href = url; navigate({ to: "/pedidos" }); }
                else window.location.assign(url);
              } catch (err) {
                payTab?.close();
                setBusy(false);
                toast.error(err instanceof Error ? err.message : "Não foi possível abrir o pagamento.", { duration: 10000 });
                navigate({ to: "/pedidos" });
              }
              return;
            }
            setBusy(false);
            if (settings.whatsapp_orders) {
              const url = whatsappUrl(STORE.whatsapp, whatsappMessage({
                ...order,
                items: order.items as { name: string; qty: number; price: number }[],
                subtotal: Number(order.subtotal ?? 0),
                shipping_fee: Number(order.shipping_fee),
                total: Number(order.total),
              }));
              window.open(url, "_blank", "noopener");
              toast.success("Pedido registrado! Envie o resumo pelo WhatsApp para confirmar.", {
                duration: 15000,
                action: { label: "Abrir WhatsApp", onClick: () => window.open(url, "_blank", "noopener") },
              });
            } else {
              toast.success("Pedido enviado! Entraremos em contato.");
            }
            navigate({ to: "/pedidos" });
          }}
        >
          <input className={inputCls} required placeholder="Seu nome" value={f.name} onChange={set("name")} />
          <input className={inputCls} required placeholder="Telefone / WhatsApp" value={f.phone} onChange={set("phone")} />
          {settings.cpf_field && (
            <div>
              <input className={inputCls} inputMode="numeric" placeholder="CPF na nota (opcional)" value={f.cpf} onChange={(e) => setF({ ...f, cpf: formatCpf(e.target.value) })} />
              {f.cpf.length === 14 && !isValidCpf(f.cpf) && <p className="mt-1 text-xs text-destructive">CPF inválido.</p>}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {["entrega", "retirada"].map((d) => (
              <label key={d} className={`flex h-11 cursor-pointer items-center justify-center rounded-md border text-sm font-semibold capitalize ${f.delivery === d ? "border-primary bg-accent text-primary" : "text-muted-foreground"}`}>
                <input type="radio" className="sr-only" checked={f.delivery === d} onChange={() => setF({ ...f, delivery: d })} />{d}
              </label>
            ))}
          </div>

          {isDelivery ? (
            <div className="grid gap-3 rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-semibold"><Truck className="h-4 w-4 text-primary" />Endereço de entrega</div>
              <div className="relative">
                <input className={inputCls} required inputMode="numeric" placeholder="CEP" value={f.cep} onChange={(e) => onCep(e.target.value)} />
                {cepBusy && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
              </div>
              {cepMsg && <p className="text-xs text-muted-foreground">{cepMsg}</p>}
              <input className={inputCls} required placeholder="Rua" value={f.street} onChange={set("street")} />
              <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-2">
                <input className={inputCls} required placeholder="Número" value={f.number} onChange={set("number")} />
                <input className={inputCls} placeholder="Complemento (opcional)" value={f.complement} onChange={set("complement")} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={inputCls} required placeholder="Bairro" value={f.neighborhood} onChange={set("neighborhood")} />
                <input className={inputCls} required placeholder="Cidade" value={f.city} onChange={set("city")} />
              </div>
              {settings.quadra_lote_fields && (
                <div className="grid grid-cols-2 gap-2">
                  <input className={inputCls} placeholder="Quadra" value={f.quadra} onChange={set("quadra")} />
                  <input className={inputCls} placeholder="Lote" value={f.lote} onChange={set("lote")} />
                </div>
              )}
              <input
                className={inputCls}
                required={settings.require_reference}
                placeholder={settings.require_reference ? "Ponto de referência" : "Ponto de referência (opcional)"}
                value={f.reference}
                onChange={set("reference")}
              />
              {canQuote && zones && (
                zone ? (
                  <p className="rounded-md bg-accent px-3 py-2 text-sm font-semibold text-primary">
                    Frete para {zone.name}: {zone.price > 0 ? brl(zone.price) : "grátis"}
                  </p>
                ) : (
                  <p className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive">
                    Ainda não entregamos neste endereço. Escolha retirada ou fale conosco pelo{" "}
                    <a className="font-semibold underline" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>.
                  </p>
                )
              )}
            </div>
          ) : (
            <p className="rounded-md bg-accent px-3 py-2 text-sm text-primary">Retire na loja: {STORE.address}</p>
          )}

          {modes.length === 0 ? (
            <p className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive">
              No momento não há modalidades de pedido disponíveis. Fale conosco pelo{" "}
              <a className="font-semibold underline" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>.
            </p>
          ) : (
            <div className="grid gap-3 rounded-lg border p-3">
              <div className="flex items-center gap-2 text-sm font-semibold"><CalendarClock className="h-4 w-4 text-primary" />Quando?</div>
              {modes.length > 1 && (
                <div className="grid grid-cols-2 gap-2">
                  {modes.map((m) => (
                    <label key={m} className={`flex h-11 cursor-pointer items-center justify-center rounded-md border text-sm font-semibold ${activeMode === m ? "border-primary bg-accent text-primary" : "text-muted-foreground"}`}>
                      <input type="radio" className="sr-only" checked={activeMode === m} onChange={() => setMode(m)} />
                      {m === "imediato" ? "Para agora" : "Agendar"}
                    </label>
                  ))}
                </div>
              )}
              {activeMode === "imediato" ? (
                <p className="text-sm text-muted-foreground">Pedido para agora, sem agendamento.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <select className={inputCls} required value={f.day} onChange={(e) => setF({ ...f, day: e.target.value, hour: "" })}>
                    <option value="">Data</option>
                    {days.map((d) => <option key={d} value={d}>{formatDay(d)}</option>)}
                  </select>
                  <select className={inputCls} required value={f.hour} disabled={!f.day} onChange={set("hour")}>
                    <option value="">Horário</option>
                    {slots.map((h) => <option key={h} value={h}>{slotLabel(h)}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {payments.length > 1 ? (
            <select className={inputCls} value={payment} onChange={set("payment")}>
              {payments.map((p) => <option key={p} value={p}>{PAYMENT[p]}</option>)}
            </select>
          ) : (
            <p className="rounded-md border px-3 py-2 text-sm"><span className="font-semibold">Pagamento:</span> {PAYMENT["online"]}</p>
          )}
          {payOnline && <p className="-mt-1 text-xs text-muted-foreground">Você será levado ao Mercado Pago para pagar com Pix, cartão de crédito ou débito. O pedido é confirmado após o pagamento.</p>}
          <textarea className={`${inputCls} h-24 py-2`} placeholder="Observações (mensagem do cartão, horário...)" value={f.notes} onChange={set("notes")} />
          <button disabled={busy || (isDelivery && !zone) || !activeMode} className={btnPrimary}>{busy ? "Aguarde..." : payOnline ? "Ir para o pagamento" : "Enviar pedido"} · {brl(grand)}</button>
        </form>
      )}
    </PageShell>
  );
}
