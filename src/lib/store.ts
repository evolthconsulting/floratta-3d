import { supabase } from "@/integrations/supabase/client";

export const STORE = {
  name: "Floratta Floricultura",
  city: "Cabo Frio - RJ",
  hours: "Aberto até às 17h00",
  about: "Desde 2019 oferecendo afeto em forma de flores! 💐",
  instagram: "florattaonline",
  phone: "(22) 99995-6567",
  whatsapp: "5522999956567",
  address: "Rua Rui Barbosa, 693, Centro, Cabo Frio - RJ",
  cnpj: "21.125.294/0001-58",
};

export type Category = { id: string; name: string; image_url: string | null; position: number };
export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  description: string;
  price: number;
  old_price: number | null;
  image_url: string | null;
  available: boolean;
  position: number;
};

export const brl = (n: number) =>
  Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const catalogQuery = {
  queryKey: ["catalog"],
  queryFn: async () => {
    const [c, p] = await Promise.all([
      supabase.from("categories").select("*").order("position"),
      supabase.from("products").select("*").order("position"),
    ]);
    if (c.error) throw c.error;
    if (p.error) throw p.error;
    return { categories: c.data as Category[], products: p.data as Product[] };
  },
};
