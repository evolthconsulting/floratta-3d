import { describe, expect, it } from "vitest";
import { matchZone, type ShippingZone } from "@/lib/shipping";

const zone = (z: Partial<ShippingZone>): ShippingZone => ({
  id: z.name ?? "z",
  name: "z",
  price: 0,
  neighborhoods: [],
  cep_start: null,
  cep_end: null,
  active: true,
  position: 0,
  ...z,
});

const centro = zone({ name: "Centro", price: 10, neighborhoods: ["Centro", "Passagem"], position: 0 });
const buzios = zone({ name: "Búzios", price: 35, cep_start: "28950-000", cep_end: "28954-999", position: 1 });
const caboFrio = zone({ name: "Cabo Frio (demais)", price: 20, cep_start: "28900000", cep_end: "28929999", position: 2 });

describe("shipping price by region", () => {
  it("charges the neighborhood price, ignoring accents and case", () => {
    expect(matchZone([centro, caboFrio], "28907000", "  passágem ")?.price).toBe(10);
  });

  it("charges the CEP-range price when the neighborhood is not listed", () => {
    expect(matchZone([centro, buzios, caboFrio], "28951-120", "Geribá")?.price).toBe(35);
  });

  it("prefers a neighborhood match over a CEP range that also covers the address", () => {
    expect(matchZone([caboFrio, centro], "28907000", "Centro")?.name).toBe("Centro");
  });

  it("returns no price for an address outside every region", () => {
    expect(matchZone([centro, buzios, caboFrio], "20040002", "Copacabana")).toBeNull();
  });

  it("ignores regions the owner turned off", () => {
    expect(matchZone([{ ...centro, active: false }], "28907000", "Centro")).toBeNull();
  });
});
