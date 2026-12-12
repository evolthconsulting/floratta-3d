CREATE TABLE public.shipping_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric NOT NULL DEFAULT 0,
  neighborhoods text[] NOT NULL DEFAULT '{}',
  cep_start text,
  cep_end text,
  active boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.shipping_zones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shipping_zones TO authenticated;
GRANT ALL ON public.shipping_zones TO service_role;

ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read zones" ON public.shipping_zones FOR SELECT USING (true);
CREATE POLICY "admin write zones" ON public.shipping_zones FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

ALTER TABLE public.orders
  ADD COLUMN cep text,
  ADD COLUMN neighborhood text,
  ADD COLUMN subtotal numeric,
  ADD COLUMN shipping_fee numeric NOT NULL DEFAULT 0,
  ADD COLUMN shipping_zone text;

CREATE OR REPLACE FUNCTION public.normalize_text(t text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT regexp_replace(
    lower(trim(translate(coalesce(t, ''),
      'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ',
      'aaaaaeeeeiiiiooooouuuucaaaaaeeeeiiiiooooouuuuc'))),
    '\s+', ' ', 'g')
$$;

CREATE OR REPLACE FUNCTION public.quote_shipping(_cep text, _neighborhood text)
RETURNS TABLE (zone_id uuid, zone_name text, price numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH c AS (
    SELECT regexp_replace(coalesce(_cep, ''), '\D', '', 'g') AS cep,
           public.normalize_text(_neighborhood) AS nb
  ), m AS (
    SELECT z.*, (
      c.nb <> '' AND EXISTS (
        SELECT 1 FROM unnest(z.neighborhoods) n WHERE public.normalize_text(n) = c.nb
      )
    ) AS nb_match,
    (
      length(c.cep) = 8
      AND length(regexp_replace(coalesce(z.cep_start, ''), '\D', '', 'g')) = 8
      AND length(regexp_replace(coalesce(z.cep_end, ''), '\D', '', 'g')) = 8
      AND c.cep BETWEEN regexp_replace(z.cep_start, '\D', '', 'g') AND regexp_replace(z.cep_end, '\D', '', 'g')
    ) AS cep_match
    FROM public.shipping_zones z, c
    WHERE z.active
  )
  SELECT m.id, m.name, m.price FROM m
  WHERE m.nb_match OR m.cep_match
  ORDER BY m.nb_match DESC, m.position, m.created_at
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.orders_apply_pricing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _sub numeric := 0;
  _item jsonb;
  _price numeric;
  _q record;
BEGIN
  FOR _item IN SELECT * FROM jsonb_array_elements(NEW.items) LOOP
    SELECT p.price INTO _price FROM public.products p
      WHERE p.id = (_item->>'id')::uuid AND p.available;
    IF _price IS NULL THEN
      RAISE EXCEPTION 'Produto indisponível: %', _item->>'name';
    END IF;
    _sub := _sub + _price * greatest(coalesce((_item->>'qty')::int, 0), 0);
  END LOOP;
  NEW.subtotal := _sub;

  IF NEW.delivery_type = 'entrega' THEN
    SELECT * INTO _q FROM public.quote_shipping(NEW.cep, NEW.neighborhood);
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Ainda não entregamos neste endereço. Escolha retirada ou fale conosco pelo WhatsApp.';
    END IF;
    NEW.shipping_fee := _q.price;
    NEW.shipping_zone := _q.zone_name;
  ELSE
    NEW.shipping_fee := 0;
    NEW.shipping_zone := NULL;
  END IF;

  NEW.total := _sub + NEW.shipping_fee;
  RETURN NEW;
END
$$;

CREATE TRIGGER orders_apply_pricing
BEFORE INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.orders_apply_pricing();