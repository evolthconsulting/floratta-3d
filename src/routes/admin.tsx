import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { brl, catalogQuery, type Product } from "@/lib/store";
import { formatCep, onlyDigits, shippingZonesQuery, type ShippingZone } from "@/lib/shipping";
import { formatCpf, formatWhen, PAYMENT, PAYMENT_STATUS } from "@/lib/order-rules";
import { useStoreSettings, type StoreSettings } from "@/lib/settings";
import { PageShell, inputCls, btnPrimary, btnOutline } from "@/components/store/PageShell";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel administrativo | Floratta Floricultura" },
      { name: "description", content: "Gerencie produtos, preços, fotos e pedidos da Floratta." },
      { property: "og:title", content: "Painel | Floratta" },
      { property: "og:description", content: "Painel administrativo." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

type Draft = Partial<Product> & { name: string };

async function uploadImage(file: File) {
  const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
  const up = await supabase.storage.from("product-images").upload(path, file);
  if (up.error) throw up.error;
  const s = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (s.error) throw s.error;
  return s.data.signedUrl;
}

function Admin() {
  const { isAdmin, loading } = useAuth();
  const [tab, setTab] = useState<"produtos" | "frete" | "pedidos" | "config">("produtos");
  if (loading) return <PageShell title="Painel">{null}</PageShell>;
  if (!isAdmin)
    return (
      <PageShell title="Painel administrativo">
        <p className="text-muted-foreground">Acesso restrito a administradores.</p>
        <Link to="/auth" className={`${btnPrimary} mt-4`}>Entrar</Link>
      </PageShell>
    );
  return (
    <PageShell title="Painel administrativo" wide>
      <div className="mb-6 flex flex-wrap gap-2">
        {(["produtos", "frete", "pedidos", "config"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? btnPrimary : btnOutline}>
            {t === "produtos" ? "Produtos" : t === "frete" ? "Frete" : t === "pedidos" ? "Pedidos" : "Configurações"}
          </button>
        ))}
      </div>
      {tab === "produtos" ? <Products /> : tab === "frete" ? <Zones /> : tab === "pedidos" ? <Orders /> : <Settings />}
    </PageShell>
  );
}

function Products() {
  const { data } = useQuery(catalogQuery);
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    const row = {
      name: edit.name,
      description: edit.description ?? "",
      price: Number(edit.price ?? 0),
      old_price: edit.old_price ? Number(edit.old_price) : null,
      image_url: edit.image_url ?? null,
      category_id: edit.category_id ?? null,
      available: edit.available ?? true,
    };
    const { error } = edit.id
      ? await supabase.from("products").update(row).eq("id", edit.id)
      : await supabase.from("products").insert(row);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Produto salvo");
    setEdit(null);
    qc.invalidateQueries({ queryKey: ["catalog"] });
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir este produto?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["catalog"] });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <button className={`${btnPrimary} mb-4`} onClick={() => setEdit({ name: "", available: true, category_id: data?.categories[0]?.id ?? null })}>
          + Novo produto
        </button>
        <ul className="divide-y rounded-lg border">
          {data?.products.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3">
              {p.image_url ? <img src={p.image_url} alt="" className="h-14 w-14 shrink-0 rounded object-cover" /> : <div className="h-14 w-14 shrink-0 rounded bg-muted" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {brl(Number(p.price))} · {data.categories.find((c) => c.id === p.category_id)?.name ?? "Sem categoria"}
                  {!p.available && " · Esgotado"}
                </p>
              </div>
              <button className="text-sm font-semibold text-primary" onClick={() => setEdit(p)}>Editar</button>
              <button className="text-sm text-destructive" onClick={() => remove(p.id)}>Excluir</button>
            </li>
          ))}
        </ul>
      </div>

      {edit && (
        <div className="h-fit space-y-3 rounded-lg border p-4 lg:sticky lg:top-4">
          <h2 className="font-bold">{edit.id ? "Editar produto" : "Novo produto"}</h2>
          {edit.image_url && <img src={edit.image_url} alt="" className="aspect-square w-full rounded object-cover" />}
          <label className="block text-sm font-medium">
            Foto
            <input
              type="file"
              accept="image/*"
              className="mt-1 block w-full text-sm"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  toast.loading("Enviando foto...", { id: "up" });
                  const url = await uploadImage(file);
                  setEdit((d) => (d ? { ...d, image_url: url } : d));
                  toast.success("Foto enviada", { id: "up" });
                } catch (err) {
                  toast.error((err as Error).message, { id: "up" });
                }
              }}
            />
          </label>
          <input className={inputCls} placeholder="Nome" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          <textarea className={`${inputCls} h-24 py-2`} placeholder="Descrição" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">Preço (R$)<input className={inputCls} type="number" step="0.01" min="0" value={edit.price ?? ""} onChange={(e) => setEdit({ ...edit, price: e.target.value as unknown as number })} /></label>
            <label className="text-sm">Preço antigo (opcional)<input className={inputCls} type="number" step="0.01" min="0" value={edit.old_price ?? ""} onChange={(e) => setEdit({ ...edit, old_price: (e.target.value || null) as unknown as number })} /></label>
          </div>
          <select className={inputCls} value={edit.category_id ?? ""} onChange={(e) => setEdit({ ...edit, category_id: e.target.value || null })}>
            <option value="">Sem categoria</option>
            {data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={edit.available ?? true} onChange={(e) => setEdit({ ...edit, available: e.target.checked })} /> Disponível
          </label>
          <div className="flex gap-2">
            <button disabled={busy || !edit.name} onClick={save} className={`${btnPrimary} flex-1`}>Salvar</button>
            <button onClick={() => setEdit(null)} className={btnOutline}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}

type OrderItem = { name: string; qty: number };

function Orders() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  if (!data?.length) return <p className="text-muted-foreground">Nenhum pedido ainda.</p>;
  return (
    <ul className="space-y-3">
      {data.map((o) => (
        <li key={o.id} className="rounded-lg border p-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-semibold">{o.customer_name} · {o.phone}</span>
            <select
              value={o.status}
              className="rounded border px-2 py-1"
              onChange={async (e) => {
                const { error } = await supabase.from("orders").update({ status: e.target.value }).eq("id", o.id);
                if (error) { toast.error(error.message); return; }
                qc.invalidateQueries({ queryKey: ["admin-orders"] });
              }}
            >
              {["recebido", "em preparo", "saiu para entrega", "concluído", "cancelado"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <p className="mt-1 text-muted-foreground">
            {new Date(o.created_at).toLocaleString("pt-BR")} · {o.delivery_type}{o.address ? ` · ${o.address}` : ""} · {PAYMENT[o.payment_method] ?? o.payment_method}
          </p>
          {o.payment_method === "online" && (
            <p className={`mt-1 font-semibold ${o.payment_status === "aprovado" ? "text-primary" : "text-destructive"}`}>
              {PAYMENT_STATUS[o.payment_status] ?? o.payment_status}
              {o.paid_at ? ` em ${formatWhen(o.paid_at)}` : ""}
              {o.mp_payment_id ? ` · Mercado Pago nº ${o.mp_payment_id}` : ""}
            </p>
          )}
          {o.order_mode === "agendado" && o.scheduled_for && <p className="mt-1 font-semibold">Agendado para {formatWhen(o.scheduled_for)}</p>}
          {o.order_mode === "imediato" && <p className="mt-1 font-semibold">Para agora</p>}
          {(o.quadra || o.lote) && <p className="text-muted-foreground">{o.quadra ? `Quadra ${o.quadra}` : ""}{o.quadra && o.lote ? " · " : ""}{o.lote ? `Lote ${o.lote}` : ""}</p>}
          {o.reference_point && <p className="text-muted-foreground">Referência: {o.reference_point}</p>}
          {o.cpf && <p className="text-muted-foreground">CPF na nota: {formatCpf(o.cpf)}</p>}
          <ul className="mt-2">{(o.items as OrderItem[]).map((i, k) => <li key={k}>{i.qty}x {i.name}</li>)}</ul>
          {o.notes && <p className="mt-1 italic text-muted-foreground">{o.notes}</p>}
          {o.delivery_type === "entrega" && (
            <p className="mt-2 text-right text-muted-foreground">
              Frete{o.shipping_zone ? ` (${o.shipping_zone})` : ""}: {brl(Number(o.shipping_fee))}
            </p>
          )}
          <p className="mt-1 text-right font-semibold">{brl(Number(o.total))}</p>
        </li>
      ))}
    </ul>
  );
}

type ZoneDraft = {
  id?: string;
  name: string;
  price: string;
  neighborhoods: string;
  cep_start: string;
  cep_end: string;
  active: boolean;
  position: number;
};

const emptyZone = (position: number): ZoneDraft => ({ name: "", price: "", neighborhoods: "", cep_start: "", cep_end: "", active: true, position });
const toDraft = (z: ShippingZone): ZoneDraft => ({
  id: z.id,
  name: z.name,
  price: String(z.price),
  neighborhoods: z.neighborhoods.join(", "),
  cep_start: z.cep_start ? formatCep(z.cep_start) : "",
  cep_end: z.cep_end ? formatCep(z.cep_end) : "",
  active: z.active,
  position: z.position,
});

function Zones() {
  const qc = useQueryClient();
  const { data } = useQuery(shippingZonesQuery);
  const [edit, setEdit] = useState<ZoneDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["shipping-zones"] });

  const save = async () => {
    if (!edit) return;
    const neighborhoods = edit.neighborhoods.split(/[,\n;]/).map((s) => s.trim()).filter(Boolean);
    const s = onlyDigits(edit.cep_start);
    const e = onlyDigits(edit.cep_end);
    if ((s || e) && (s.length !== 8 || e.length !== 8)) { toast.error("Informe os dois CEPs da faixa com 8 dígitos."); return; }
    if (s && e && s > e) { toast.error("O CEP inicial deve ser menor que o final."); return; }
    if (!neighborhoods.length && !s) { toast.error("Informe pelo menos um bairro ou uma faixa de CEP."); return; }
    setBusy(true);
    const row = {
      name: edit.name.trim(),
      price: Number(edit.price || 0),
      neighborhoods,
      cep_start: s || null,
      cep_end: e || null,
      active: edit.active,
      position: edit.position,
    };
    const { error } = edit.id
      ? await supabase.from("shipping_zones").update(row).eq("id", edit.id)
      : await supabase.from("shipping_zones").insert(row);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Região salva");
    setEdit(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir esta região de entrega?")) return;
    const { error } = await supabase.from("shipping_zones").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <p className="mb-4 text-sm text-muted-foreground">
          Cadastre as regiões onde você entrega e o valor do frete de cada uma. O cliente vê o frete assim que informa o CEP e o bairro.
          Se o bairro estiver em uma região, vale o valor dela; se não, vale a faixa de CEP. Endereços fora de todas as regiões não podem pedir entrega.
        </p>
        <button className={`${btnPrimary} mb-4`} onClick={() => setEdit(emptyZone(data?.length ?? 0))}>+ Nova região</button>
        {!data?.length ? (
          <p className="text-muted-foreground">Nenhuma região cadastrada. Enquanto isso, os clientes só conseguem escolher retirada.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {data.map((z) => (
              <li key={z.id} className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {z.name} · {z.price > 0 ? brl(z.price) : "Grátis"}
                    {!z.active && <span className="ml-2 text-xs font-normal text-muted-foreground">(desativada)</span>}
                  </p>
                  {z.neighborhoods.length > 0 && <p className="text-sm text-muted-foreground">Bairros: {z.neighborhoods.join(", ")}</p>}
                  {z.cep_start && z.cep_end && <p className="text-sm text-muted-foreground">CEP: {formatCep(z.cep_start)} a {formatCep(z.cep_end)}</p>}
                </div>
                <button className="text-sm font-semibold text-primary" onClick={() => setEdit(toDraft(z))}>Editar</button>
                <button className="text-sm text-destructive" onClick={() => remove(z.id)}>Excluir</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {edit && (
        <div className="h-fit space-y-3 rounded-lg border p-4 lg:sticky lg:top-4">
          <h2 className="font-bold">{edit.id ? "Editar região" : "Nova região"}</h2>
          <label className="block text-sm">Nome da região<input className={inputCls} placeholder="Ex.: Centro, Búzios" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
          <label className="block text-sm">Valor do frete (R$)<input className={inputCls} type="number" step="0.01" min="0" placeholder="0 = grátis" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /></label>
          <label className="block text-sm">
            Bairros (separados por vírgula)
            <textarea className={`${inputCls} h-20 py-2`} placeholder="Centro, Passagem, Braga" value={edit.neighborhoods} onChange={(e) => setEdit({ ...edit, neighborhoods: e.target.value })} />
          </label>
          <div>
            <p className="text-sm">Faixa de CEP (opcional)</p>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input className={inputCls} inputMode="numeric" placeholder="De 28900-000" value={edit.cep_start} onChange={(e) => setEdit({ ...edit, cep_start: formatCep(e.target.value) })} />
              <input className={inputCls} inputMode="numeric" placeholder="Até 28929-999" value={edit.cep_end} onChange={(e) => setEdit({ ...edit, cep_end: formatCep(e.target.value) })} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Ativa
          </label>
          <div className="flex gap-2">
            <button disabled={busy || !edit.name.trim()} onClick={save} className={`${btnPrimary} flex-1`}>Salvar</button>
            <button onClick={() => setEdit(null)} className={btnOutline}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}

type ToggleKey = Exclude<keyof StoreSettings, "show_footer">;
const ORDER_TOGGLES: [ToggleKey, string, string][] = [
  ["immediate_orders", "Trabalhar com pedidos imediatos", "O cliente pode pedir para agora, sem agendamento."],
  ["scheduled_orders", "Trabalhar com agendamento", "O cliente escolhe a data e o horário do pedido."],
  ["auto_complete_24h", "Finalizar pedidos automaticamente após 24 horas", "Pedidos ainda em aberto 24 horas depois (ou do horário agendado) passam para concluído. Pedidos cancelados ou concluídos não mudam."],
  ["pay_on_delivery", "Aceitar pagamento na entrega", "Além do pagamento pelo site (Pix, crédito ou débito), o cliente pode escolher pagar na entrega ou retirada. Desligado: o cliente sempre paga antes."],
];
const SITE_TOGGLES: [ToggleKey, string, string][] = [
  ["whatsapp_orders", "Enviar pedidos pelo WhatsApp", "Depois de finalizar, o cliente é levado ao WhatsApp da loja com o resumo do pedido."],
  ["promo_popup", "Mostrar tela de promoções no site", "Abre uma janela com os produtos em promoção (com preço antigo) quando o cliente entra na loja."],
  ["cpf_field", "Mostrar campo de CPF na nota", "Mostra um campo opcional de CPF ao finalizar o pedido."],
  ["require_reference", "Exigir ponto de referência no endereço", "Quando desligado, o ponto de referência fica opcional."],
  ["quadra_lote_fields", "Mostrar campos de Quadra e Lote", "Mostra os campos Quadra e Lote no endereço de entrega."],
];

function Settings() {
  const qc = useQueryClient();
  const { data } = useStoreSettings();
  const [saving, setSaving] = useState<string | null>(null);
  if (!data) return <p className="text-muted-foreground">Carregando...</p>;

  const update = async (key: keyof StoreSettings, value: boolean) => {
    setSaving(key);
    const { error } = await supabase
      .from("store_settings")
      .upsert({ id: true, ...({ [key]: value } as Partial<StoreSettings>), updated_at: new Date().toISOString() }, { onConflict: "id" });
    setSaving(null);
    if (error) { toast.error(error.message); return; }
    toast.success("Configuração salva");
    qc.invalidateQueries({ queryKey: ["store-settings"] });
  };

  const row = ([key, label, help]: [ToggleKey, string, string]) => (
    <li key={key} className="flex items-start gap-3 p-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-muted-foreground">{help}</p>
      </div>
      <label className="flex shrink-0 items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4" checked={data[key]} disabled={saving === key} onChange={(e) => update(key, e.target.checked)} />
        {data[key] ? "Ativado" : "Desativado"}
      </label>
    </li>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <section>
        <h2 className="mb-2 font-bold">Pedidos</h2>
        <ul className="divide-y rounded-lg border">{ORDER_TOGGLES.map(row)}</ul>
        {!data.immediate_orders && !data.scheduled_orders && (
          <p className="mt-2 text-sm text-destructive">Com as duas opções desligadas, os clientes não conseguem fazer pedidos.</p>
        )}
      </section>
      <section>
        <h2 className="mb-2 font-bold">Site</h2>
        <ul className="divide-y rounded-lg border">
          {SITE_TOGGLES.map(row)}
          <li className="flex flex-wrap items-start gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Mostrar rodapé no site</p>
              <p className="text-sm text-muted-foreground">
                {data.show_footer === null ? "Ainda não definido. Enquanto isso, o rodapé continua aparecendo." : "Mostra ou esconde o rodapé, sem apagar o conteúdo."}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              {([[true, "Mostrar"], [false, "Ocultar"]] as const).map(([v, l]) => (
                <button key={l} disabled={saving === "show_footer"} onClick={() => update("show_footer", v)} className={`${data.show_footer === v ? btnPrimary : btnOutline} h-9 px-3`}>
                  {l}
                </button>
              ))}
            </div>
          </li>
        </ul>
      </section>
    </div>
  );
}
