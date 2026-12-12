import { brl } from "@/lib/store";
import type { StoreSettings } from "@/lib/settings";

export type OrderMode = "imediato" | "agendado";

/** Which order types the customer may choose, given the panel settings. Empty = none available. */
export function availableModes(s: Pick<StoreSettings, "immediate_orders" | "scheduled_orders">): OrderMode[] {
  const out: OrderMode[] = [];
  if (s.immediate_orders) out.push("imediato");
  if (s.scheduled_orders) out.push("agendado");
  return out;
}

/** Brazilian CPF check-digit validation (same rule as the DB function is_valid_cpf). */
export function isValidCpf(value: string): boolean {
  const d = value.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (len: number) => {
    let s = 0;
    for (let i = 0; i < len; i++) s += Number(d[i]) * (len + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}

export const formatCpf = (value: string) => {
  const d = value.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
};

/* ---------- Scheduling ---------- */

/** Store time zone offset (Brazil has no daylight saving since 2019). */
const TZ_OFFSET = "-03:00";
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Opening hours per weekday (0 = domingo). Same rule as the DB function is_store_slot. */
export const SLOT_HOURS_BY_WEEKDAY: Record<number, number[]> = {
  0: [],
  1: range(9, 17), 2: range(9, 17), 3: range(9, 17), 4: range(9, 17), 5: range(9, 17),
  6: range(9, 12),
};
export const LEAD_HOURS = 2;
export const SCHEDULE_DAYS = 30;

const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar date (YYYY-MM-DD) in the store time zone. */
function storeDate(d: Date) {
  const local = new Date(d.getTime() - 3 * 3600_000);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
}

export const slotDate = (date: string, hour: number) => new Date(`${date}T${pad(hour)}:00:00${TZ_OFFSET}`);

/** Weekday (0 = domingo) of a YYYY-MM-DD date. */
export const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** Next SCHEDULE_DAYS days (store time zone) that still have at least one free slot. */
export function scheduleDays(now = new Date()): string[] {
  const days: string[] = [];
  for (let i = 0; i < SCHEDULE_DAYS; i++) {
    const day = storeDate(new Date(now.getTime() + i * 86400_000));
    if (scheduleSlots(day, now).length) days.push(day);
  }
  return days;
}

/** Hourly slots for a day within opening hours, at least LEAD_HOURS from now. */
export function scheduleSlots(date: string, now = new Date()): number[] {
  const min = now.getTime() + LEAD_HOURS * 3600_000;
  return (SLOT_HOURS_BY_WEEKDAY[weekdayOf(date)] ?? []).filter((h) => slotDate(date, h).getTime() >= min);
}

export const slotLabel = (h: number) => `${pad(h)}:00`;

export function formatDay(date: string) {
  return slotDate(date, 12).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
}

export const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

/* ---------- WhatsApp ---------- */

export type WhatsappOrder = {
  customer_name: string;
  items: { name: string; qty: number; price: number }[];
  delivery_type: string;
  address: string | null;
  reference_point?: string | null;
  order_mode?: string | null;
  scheduled_for?: string | null;
  payment_method: string;
  payment_status?: string | null;
  subtotal: number;
  shipping_fee: number;
  total: number;
};

/* ---------- Payment ---------- */

export const PAYMENT: Record<string, string> = {
  online: "Pago pelo site (Pix, crédito ou débito)",
  pix: "Pix na entrega",
  cartao: "Cartão na entrega",
  dinheiro: "Dinheiro na entrega",
};

/** Payment options the customer may pick. Online is always offered; on-delivery only when the owner allows it. */
export function availablePayments(s: Pick<StoreSettings, "pay_on_delivery">): string[] {
  return s.pay_on_delivery ? ["online", "pix", "cartao", "dinheiro"] : ["online"];
}

export const PAYMENT_STATUS: Record<string, string> = {
  pendente: "Aguardando pagamento",
  aprovado: "Pago",
  recusado: "Pagamento recusado",
  estornado: "Pagamento estornado",
  "na entrega": "Pagar na entrega",
};

/** Maps a Mercado Pago payment status to the order's payment_status. */
export function mpPaymentStatus(s: string): string {
  if (s === "approved") return "aprovado";
  if (s === "refunded" || s === "charged_back") return "estornado";
  if (s === "rejected" || s === "cancelled") return "recusado";
  return "pendente";
}

export function whatsappMessage(o: WhatsappOrder): string {
  const lines = [
    `*Novo pedido* - ${o.customer_name}`,
    "",
    ...o.items.map((i) => `${i.qty}x ${i.name} - ${brl(i.price * i.qty)}`),
    "",
    `Subtotal: ${brl(o.subtotal)}`,
  ];
  if (o.delivery_type === "entrega") {
    lines.push(`Frete: ${o.shipping_fee > 0 ? brl(o.shipping_fee) : "Grátis"}`);
    lines.push(`Entrega: ${o.address ?? ""}`);
    if (o.reference_point) lines.push(`Referência: ${o.reference_point}`);
  } else {
    lines.push("Retirada na loja");
  }
  lines.push(o.order_mode === "agendado" && o.scheduled_for ? `Agendado para: ${formatWhen(o.scheduled_for)}` : "Para agora");
  lines.push(`Pagamento: ${PAYMENT[o.payment_method] ?? o.payment_method}${o.payment_method === "online" && o.payment_status ? ` - ${PAYMENT_STATUS[o.payment_status] ?? o.payment_status}` : ""}`);
  lines.push(`*Total: ${brl(o.total)}*`);
  return lines.join("\n");
}

export const whatsappUrl = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
