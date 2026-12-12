import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type StoreSettings = {
  immediate_orders: boolean;
  scheduled_orders: boolean;
  auto_complete_24h: boolean;
  whatsapp_orders: boolean;
  promo_popup: boolean;
  cpf_field: boolean;
  /** null = the owner has not chosen yet; the footer keeps showing until then. */
  show_footer: boolean | null;
  require_reference: boolean;
  quadra_lote_fields: boolean;
  pay_on_delivery: boolean;
};

/** Values used while the owner has never saved the settings (must match the DB column defaults). */
export const DEFAULT_SETTINGS: StoreSettings = {
  immediate_orders: false,
  scheduled_orders: true,
  auto_complete_24h: false,
  whatsapp_orders: true,
  promo_popup: true,
  cpf_field: false,
  show_footer: null,
  require_reference: true,
  quadra_lote_fields: false,
  pay_on_delivery: false,
};

export const storeSettingsQuery = {
  queryKey: ["store-settings"],
  queryFn: async (): Promise<StoreSettings> => {
    const { data, error } = await supabase.from("store_settings").select("*").eq("id", true).maybeSingle();
    if (error) throw error;
    if (!data) return DEFAULT_SETTINGS;
    const out = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof StoreSettings)[]) {
      (out as Record<string, unknown>)[k] = data[k];
    }
    return out;
  },
};

export function useStoreSettings() {
  return useQuery(storeSettingsQuery);
}
