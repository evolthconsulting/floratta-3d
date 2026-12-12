import { createFileRoute } from "@tanstack/react-router";
import { applyMpPayment, mpFetch, type MpPayment } from "@/lib/payments.server";

// Mercado Pago payment notifications. The payload is only used for the payment id;
// the payment itself is always re-fetched from Mercado Pago with our token, so a forged call changes nothing.
export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let body: { type?: string; topic?: string; action?: string; data?: { id?: string | number } } = {};
        try { body = await request.json(); } catch { /* query-string style notification */ }

        const type = body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
        const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
        if (type !== "payment" || !/^\d{1,20}$/.test(id)) return new Response("ignored", { status: 200 });

        try {
          const payment = await mpFetch<MpPayment>(`/v1/payments/${id}`);
          await applyMpPayment(payment);
        } catch (e) {
          console.error("mercadopago webhook", e);
          return new Response("retry", { status: 500 });
        }
        return new Response("ok", { status: 200 });
      },
    },
  },
});
