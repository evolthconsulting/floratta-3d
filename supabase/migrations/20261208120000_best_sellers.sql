-- Ranking público de mais vendidos (usado pelo filtro "Mais vendidos" em /produtos).
-- Soma as quantidades dos itens de pedidos não cancelados e com pagamento não recusado/estornado.
-- security definer: expõe apenas product_id + quantidade total, sem dados de clientes.
create or replace function public.best_sellers()
returns table (product_id text, qty bigint)
language sql
stable
security definer
set search_path = public
as $$
  select (i->>'id') as product_id,
         sum(coalesce((i->>'qty')::int, 0))::bigint as qty
  from public.orders o
  cross join lateral jsonb_array_elements(o.items::jsonb) as i
  where o.status <> 'cancelado'
    and coalesce(o.payment_status, '') not in ('recusado', 'estornado')
  group by 1
  order by qty desc
  limit 200;
$$;

grant execute on function public.best_sellers() to anon, authenticated;
