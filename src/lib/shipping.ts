import { supabase } from "@/integrations/supabase/client";

export type ShippingZone = {
  id: string;
  name: string;
  price: number;
  neighborhoods: string[];
  cep_start: string | null;
  cep_end: string | null;
  active: boolean;
  position: number;
};

export const onlyDigits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

export const formatCep = (s: string) => {
  const d = onlyDigits(s).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export const normalizeText = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

/**
 * Same rule as the database function `quote_shipping` (which is what the order
 * actually charges): a neighborhood match wins over a CEP-range match; ties go to
 * the zone listed first. Inactive zones never match.
 */
export function matchZone(zones: ShippingZone[], cep: string, neighborhood: string): ShippingZone | null {
  const c = onlyDigits(cep);
  const nb = normalizeText(neighborhood);
  const sorted = zones.filter((z) => z.active).sort((a, b) => a.position - b.position);
  if (nb) {
    const byNb = sorted.find((z) => z.neighborhoods.some((n) => normalizeText(n) === nb));
    if (byNb) return byNb;
  }
  if (c.length === 8) {
    const byCep = sorted.find((z) => {
      const s = onlyDigits(z.cep_start);
      const e = onlyDigits(z.cep_end);
      return s.length === 8 && e.length === 8 && c >= s && c <= e;
    });
    if (byCep) return byCep;
  }
  return null;
}

export const shippingZonesQuery = {
  queryKey: ["shipping-zones"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("shipping_zones")
      .select("*")
      .order("position")
      .order("created_at");
    if (error) throw error;
    return data.map((z) => ({ ...z, price: Number(z.price) })) as ShippingZone[];
  },
};

export type CepAddress = { street: string; neighborhood: string; city: string; state: string };

/** Looks up a Brazilian CEP on ViaCEP. Returns null when not found. */
export async function lookupCep(cep: string): Promise<CepAddress | null> {
  const d = onlyDigits(cep);
  if (d.length !== 8) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
    if (!r.ok) return null;
    const j = await r.json();
    if (j.erro) return null;
    return { street: j.logradouro ?? "", neighborhood: j.bairro ?? "", city: j.localidade ?? "", state: j.uf ?? "" };
  } catch {
    return null;
  }
}
