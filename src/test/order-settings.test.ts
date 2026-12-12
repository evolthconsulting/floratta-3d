import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { availableModes, availablePayments, isValidCpf, mpPaymentStatus, scheduleDays, scheduleSlots, whatsappMessage } from "@/lib/order-rules";

describe("panel setting defaults", () => {
  it("immediate orders start off", () => expect(DEFAULT_SETTINGS.immediate_orders).toBe(false));
  it("scheduling starts on", () => expect(DEFAULT_SETTINGS.scheduled_orders).toBe(true));
  it("24h auto-finish starts off", () => expect(DEFAULT_SETTINGS.auto_complete_24h).toBe(false));
  it("WhatsApp orders start on", () => expect(DEFAULT_SETTINGS.whatsapp_orders).toBe(true));
  it("promo popup starts on", () => expect(DEFAULT_SETTINGS.promo_popup).toBe(true));
  it("CPF field starts off", () => expect(DEFAULT_SETTINGS.cpf_field).toBe(false));
  it("footer has no preset choice", () => expect(DEFAULT_SETTINGS.show_footer).toBeNull());
  it("reference point required by default", () => expect(DEFAULT_SETTINGS.require_reference).toBe(true));
  it("Quadra/Lote start off", () => expect(DEFAULT_SETTINGS.quadra_lote_fields).toBe(false));
  it("pay on delivery starts off", () => expect(DEFAULT_SETTINGS.pay_on_delivery).toBe(false));
});

describe("order modes", () => {
  it("no modes when both are off", () => expect(availableModes({ immediate_orders: false, scheduled_orders: false })).toEqual([]));
  it("only scheduling with defaults", () => expect(availableModes(DEFAULT_SETTINGS)).toEqual(["agendado"]));
  it("both when both on", () => expect(availableModes({ immediate_orders: true, scheduled_orders: true })).toEqual(["imediato", "agendado"]));
});

describe("CPF validation", () => {
  it("accepts a valid CPF", () => expect(isValidCpf("529.982.247-25")).toBe(true));
  it("rejects a wrong check digit", () => expect(isValidCpf("529.982.247-24")).toBe(false));
  it("rejects repeated digits", () => expect(isValidCpf("111.111.111-11")).toBe(false));
});

describe("schedule slots", () => {
  const early = new Date("2026-10-20T06:00:00-03:00");
  it("only offers slots at least 2h ahead (store time)", () => {
    // Wednesday 10:30 in Cabo Frio
    const now = new Date("2026-10-21T10:30:00-03:00");
    expect(scheduleSlots("2026-10-21", now)).toEqual([13, 14, 15, 16, 17]);
  });
  it("weekdays run 09:00 to 17:00", () => expect(scheduleSlots("2026-10-23", early)).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]));
  it("saturday runs 09:00 to 12:00", () => expect(scheduleSlots("2026-10-24", early)).toEqual([9, 10, 11, 12]));
  it("sunday has no slots", () => expect(scheduleSlots("2026-10-25", early)).toEqual([]));
  it("sunday is never offered as a day", () => expect(scheduleDays(early)).not.toContain("2026-10-25"));
});

describe("WhatsApp summary", () => {
  it("lists items, shipping and total", () => {
    const msg = whatsappMessage({
      customer_name: "Ana",
      items: [{ name: "Buquê", qty: 2, price: 50 }],
      delivery_type: "entrega",
      address: "Rua A, 1",
      reference_point: "Perto da praça",
      payment_method: "pix",
      subtotal: 100,
      shipping_fee: 10,
      total: 110,
    });
    expect(msg).toContain("2x Buquê");
    expect(msg).toContain("Perto da praça");
    expect(msg).toMatch(/Frete: R\$\s10,00/);
    expect(msg).toMatch(/Total: R\$\s110,00/);
  });
});

describe("payment options", () => {
  it("customer must pay on the site by default", () => expect(availablePayments(DEFAULT_SETTINGS)).toEqual(["online"]));
  it("on-delivery options appear only when allowed", () => expect(availablePayments({ pay_on_delivery: true })).toEqual(["online", "pix", "cartao", "dinheiro"]));
  it("approved payment marks the order paid", () => expect(mpPaymentStatus("approved")).toBe("aprovado"));
  it("pending Pix stays awaiting payment", () => expect(mpPaymentStatus("pending")).toBe("pendente"));
  it("rejected card is refused", () => expect(mpPaymentStatus("rejected")).toBe("recusado"));
  it("refund is tracked", () => expect(mpPaymentStatus("refunded")).toBe("estornado"));
});
