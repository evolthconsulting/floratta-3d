// Server-only Mercado Pago helpers. Never import from components; use payments.functions.ts.
import { mpPaymentStatus } from "@/lib/order-rules";

const API = "https://api.mercadopago.com";

export type MpPayment = {
  id: number;
  status: string;
  external_reference: string | null;
  transaction_amount: number;
  date_approved: string | null;
};

export function mpToken() {
  const token = process.env["MERCADOPAGO_ACCESS_TOKEN"];
  if (!token) throw new Error("Pagamento online ainda não configurado.");
  return token;
}

export async function mpFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${mpToken()}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    console.error("Mercado Pago error", res.status, await res.text().catch(() => ""));
    throw new Error("Não foi possível falar com o Mercado Pago. Tente novamente.");
  }
  return (await res.json()) as T;
}

/** Writes a payment fetched from Mercado Pago (never from the caller's payload) onto its order. */
export async function applyMpPayment(p: MpPayment) {
  const orderId = p.external_reference;
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, total, payment_method, payment_status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.payment_method !== "online") return;
  // Once approved, an older pending/rejected attempt must not overwrite it.
  if (order.payment_status === "aprovado" && p.status !== "refunded" && p.status !== "charged_back") return;

  let status = mpPaymentStatus(p.status);
  if (status === "aprovado" && Number(p.transaction_amount) + 0.01 < Number(order.total)) status = "recusado";

  await supabaseAdmin
    .from("orders")
    .update({
      payment_status: status,
      mp_payment_id: String(p.id),
      paid_at: status === "aprovado" ? p.date_approved ?? new Date().toISOString() : null,
    })
    .eq("id", orderId);
}
