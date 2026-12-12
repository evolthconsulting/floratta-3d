import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { applyMpPayment, mpFetch, type MpPayment } from "@/lib/payments.server";

const orderInput = z.object({
  orderId: z.string().uuid(),
  origin: z.string().url().max(200),
});

/** Creates a Mercado Pago checkout (Pix, crédito, débito) for one of the caller's unpaid online orders. */
export const createMpCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => orderInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase
      .from("orders")
      .select("id, user_id, total, payment_method, payment_status, customer_name")
      .eq("id", data.orderId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error || !order) throw new Error("Pedido não encontrado.");
    if (order.payment_method !== "online") throw new Error("Este pedido não é pago pelo site.");
    if (order.payment_status === "aprovado") throw new Error("Este pedido já está pago.");

    const origin = new URL(data.origin).origin;
    const secure = origin.startsWith("https://");
    const back = `${origin}/pedidos?pedido=${order.id}`;
    const email = typeof context.claims?.email === "string" ? context.claims.email : undefined;

    const pref = await mpFetch<{ init_point: string }>("/checkout/preferences", {
      method: "POST",
      body: JSON.stringify({
        items: [{
          id: order.id,
          title: `Pedido Floratta #${order.id.slice(0, 8)}`,
          quantity: 1,
          currency_id: "BRL",
          unit_price: Number(order.total),
        }],
        payer: email ? { email, name: order.customer_name } : undefined,
        external_reference: order.id,
        statement_descriptor: "FLORATTA",
        payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] },
        back_urls: { success: back, pending: back, failure: back },
        ...(secure ? { auto_return: "approved", notification_url: `${origin}/api/public/mercadopago-webhook` } : {}),
      }),
    });
    return { url: pref.init_point };
  });

/** Re-reads the payment from Mercado Pago, in case the notification has not arrived yet. */
export const syncMpPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: order } = await context.supabase
      .from("orders")
      .select("id, payment_method")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order || order.payment_method !== "online") return { ok: false };
    const res = await mpFetch<{ results: MpPayment[] }>(
      `/v1/payments/search?external_reference=${order.id}&sort=date_created&criteria=desc`,
    );
    const payments = res.results ?? [];
    const best = payments.find((p) => p.status === "approved") ?? payments[0];
    if (best) await applyMpPayment(best);
    return { ok: true };
  });
