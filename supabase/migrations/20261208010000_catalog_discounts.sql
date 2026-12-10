BEGIN;
CREATE TABLE public.catalog_discounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
 percent integer NOT NULL CHECK (percent BETWEEN 1 AND 99),
 scope text NOT NULL CHECK (scope IN ('all','kind','category','product')),
 targets text[] NOT NULL DEFAULT '{}',
 enabled boolean NOT NULL DEFAULT true,
 created_by uuid NOT NULL REFERENCES auth.users(id),
 updated_by uuid NOT NULL REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((scope='all' AND cardinality(targets)=0) OR (scope<>'all' AND cardinality(targets)>0))
);
ALTER TABLE public.catalog_discounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.catalog_discounts FROM anon, authenticated;
CREATE TABLE public.catalog_discount_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 discount_id uuid NOT NULL REFERENCES public.catalog_discounts(id),
 actor_id uuid NOT NULL REFERENCES auth.users(id),
 before_value jsonb,
 after_value jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.catalog_discount_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.catalog_discount_events FROM anon, authenticated;
COMMIT;
