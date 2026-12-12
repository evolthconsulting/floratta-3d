ALTER TABLE public.store_settings ADD COLUMN pay_on_delivery boolean NOT NULL DEFAULT false;

ALTER TABLE public.orders
  ADD COLUMN payment_status text NOT NULL DEFAULT 'pendente',
  ADD COLUMN mp_payment_id text,
  ADD COLUMN paid_at timestamptz;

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
    _s.require_reference := true; _s.quadra_lote_fields := false; _s.pay_on_delivery := false;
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

  -- Payment: 'online' = paid on the site before the order goes ahead; the rest only when pay-on-delivery is on.
  IF NEW.payment_method = 'online' THEN
    NEW.payment_status := 'pendente';
  ELSIF NEW.payment_method IN ('pix', 'cartao', 'dinheiro') THEN
    IF NOT _s.pay_on_delivery THEN
      RAISE EXCEPTION 'O pagamento deve ser feito pelo site (Pix, crédito ou débito).';
    END IF;
    NEW.payment_status := 'na entrega';
  ELSE
    RAISE EXCEPTION 'Forma de pagamento inválida.';
  END IF;
  NEW.mp_payment_id := NULL;
  NEW.paid_at := NULL;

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
     AND (payment_method <> 'online' OR payment_status = 'aprovado')
     AND greatest(created_at, coalesce(scheduled_for, created_at)) < now() - interval '24 hours';
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n;
END
$$;

REVOKE EXECUTE ON FUNCTION public.complete_stale_orders() FROM PUBLIC, anon, authenticated;