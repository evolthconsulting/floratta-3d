CREATE OR REPLACE FUNCTION public.is_store_slot(_ts timestamptz)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  WITH l AS (SELECT (_ts AT TIME ZONE 'America/Sao_Paulo') AS t)
  SELECT extract(minute FROM t) = 0 AND extract(second FROM t) = 0 AND (
    (extract(isodow FROM t) BETWEEN 1 AND 5 AND extract(hour FROM t) BETWEEN 9 AND 17)
    OR (extract(isodow FROM t) = 6 AND extract(hour FROM t) BETWEEN 9 AND 12)
  ) FROM l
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
    IF NEW.scheduled_for IS NULL OR NEW.scheduled_for <= now() OR NOT public.is_store_slot(NEW.scheduled_for) THEN
      RAISE EXCEPTION 'Escolha uma data e um horário disponíveis (seg a sex 9h–17h, sáb 9h–12h).';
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