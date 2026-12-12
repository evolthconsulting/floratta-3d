CREATE TABLE public.store_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  immediate_orders boolean NOT NULL DEFAULT false,
  scheduled_orders boolean NOT NULL DEFAULT true,
  auto_complete_24h boolean NOT NULL DEFAULT false,
  whatsapp_orders boolean NOT NULL DEFAULT true,
  promo_popup boolean NOT NULL DEFAULT true,
  cpf_field boolean NOT NULL DEFAULT false,
  show_footer boolean,
  require_reference boolean NOT NULL DEFAULT true,
  quadra_lote_fields boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.store_settings.show_footer IS 'NULL = not chosen yet by the admin; the site keeps showing the footer until chosen';

GRANT SELECT ON public.store_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.store_settings TO authenticated;
GRANT ALL ON public.store_settings TO service_role;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read settings" ON public.store_settings FOR SELECT USING (true);
CREATE POLICY "admin insert settings" ON public.store_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admin update settings" ON public.store_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.orders
  ADD COLUMN order_mode text,
  ADD COLUMN scheduled_for timestamptz,
  ADD COLUMN cpf text,
  ADD COLUMN reference_point text,
  ADD COLUMN quadra text,
  ADD COLUMN lote text;

CREATE OR REPLACE FUNCTION public.is_valid_cpf(_cpf text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  d text := regexp_replace(coalesce(_cpf, ''), '\D', '', 'g');
  s int; r int; i int;
BEGIN
  IF length(d) <> 11 OR d ~ '^(\d)\1{10}$' THEN RETURN false; END IF;
  s := 0;
  FOR i IN 1..9 LOOP s := s + substr(d, i, 1)::int * (11 - i); END LOOP;
  r := (s * 10) % 11; IF r = 10 THEN r := 0; END IF;
  IF r <> substr(d, 10, 1)::int THEN RETURN false; END IF;
  s := 0;
  FOR i IN 1..10 LOOP s := s + substr(d, i, 1)::int * (12 - i); END LOOP;
  r := (s * 10) % 11; IF r = 10 THEN r := 0; END IF;
  RETURN r = substr(d, 11, 1)::int;
END
$$;

CREATE OR REPLACE FUNCTION public.orders_check_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _s public.store_settings%ROWTYPE;
BEGIN
  SELECT * INTO _s FROM public.store_settings WHERE id;
  IF NOT FOUND THEN
    _s.immediate_orders := false; _s.scheduled_orders := true; _s.cpf_field := false;
    _s.require_reference := true; _s.quadra_lote_fields := false;
  END IF;

  IF NOT _s.immediate_orders AND NOT _s.scheduled_orders THEN
    RAISE EXCEPTION 'No momento não há modalidades de pedido disponíveis.';
  END IF;

  IF NEW.order_mode = 'imediato' THEN
    IF NOT _s.immediate_orders THEN
      RAISE EXCEPTION 'Pedidos para agora não estão disponíveis. Escolha uma data e um horário.';
    END IF;
    NEW.scheduled_for := NULL;
  ELSIF NEW.order_mode = 'agendado' THEN
    IF NOT _s.scheduled_orders THEN
      RAISE EXCEPTION 'Pedidos agendados não estão disponíveis no momento.';
    END IF;
    IF NEW.scheduled_for IS NULL OR NEW.scheduled_for <= now() THEN
      RAISE EXCEPTION 'Escolha uma data e um horário disponíveis.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Escolha se o pedido é para agora ou agendado.';
  END IF;

  IF _s.cpf_field AND nullif(trim(coalesce(NEW.cpf, '')), '') IS NOT NULL THEN
    IF NOT public.is_valid_cpf(NEW.cpf) THEN
      RAISE EXCEPTION 'CPF inválido.';
    END IF;
    NEW.cpf := regexp_replace(NEW.cpf, '\D', '', 'g');
  ELSE
    NEW.cpf := NULL;
  END IF;

  IF NEW.delivery_type = 'entrega' THEN
    NEW.reference_point := nullif(trim(coalesce(NEW.reference_point, '')), '');
    IF _s.require_reference AND NEW.reference_point IS NULL THEN
      RAISE EXCEPTION 'Informe um ponto de referência para a entrega.';
    END IF;
    IF NOT _s.quadra_lote_fields THEN
      NEW.quadra := NULL; NEW.lote := NULL;
    END IF;
  ELSE
    NEW.reference_point := NULL; NEW.quadra := NULL; NEW.lote := NULL;
  END IF;

  RETURN NEW;
END
$$;

CREATE TRIGGER orders_check_settings
BEFORE INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.orders_check_settings();

CREATE OR REPLACE FUNCTION public.complete_stale_orders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer := 0;
BEGIN
  IF NOT coalesce((SELECT auto_complete_24h FROM public.store_settings WHERE id), false) THEN
    RETURN 0;
  END IF;
  UPDATE public.orders
     SET status = 'concluído'
   WHERE status IN ('recebido', 'em preparo', 'saiu para entrega')
     AND greatest(created_at, coalesce(scheduled_for, created_at)) < now() - interval '24 hours';
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END
$$;

REVOKE EXECUTE ON FUNCTION public.complete_stale_orders() FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule('complete-stale-orders', '0 * * * *', 'SELECT public.complete_stale_orders()');