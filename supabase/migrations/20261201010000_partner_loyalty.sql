BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE public.loyalty_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 enabled boolean NOT NULL DEFAULT false,
 earn_percent integer NOT NULL DEFAULT 0 CHECK(earn_percent BETWEEN 0 AND 100),
 spend_percent integer NOT NULL DEFAULT 30 CHECK(spend_percent BETWEEN 1 AND 99),
 eligible_kinds text[] NOT NULL DEFAULT ARRAY['accessory']::text[] CHECK(eligible_kinds <@ ARRAY['coffee','accessory','equipment']::text[]),
 excluded_keys text[] NOT NULL DEFAULT '{}'
);
INSERT INTO public.loyalty_settings DEFAULT VALUES;
CREATE TABLE public.loyalty_accounts (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','suspended')),
 company_name text NOT NULL, bin text NOT NULL,
 balance bigint NOT NULL DEFAULT 0 CHECK(balance BETWEEN 0 AND 9000000000000),
 reserved bigint NOT NULL DEFAULT 0 CHECK(reserved >= 0 AND reserved <= balance),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.loyalty_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.loyalty_accounts(user_id),
 request_key uuid NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','rejected','cancelled','refunded')),
 city text NOT NULL CHECK(city IN ('astana','almaty')),
 contact jsonb NOT NULL, items jsonb NOT NULL,
 subtotal bigint NOT NULL CHECK(subtotal > 0 AND subtotal <= 9000000000000),
 eligible_total bigint NOT NULL CHECK(eligible_total >= 0 AND eligible_total <= subtotal),
 spend_percent integer NOT NULL CHECK(spend_percent BETWEEN 1 AND 99),
 bonus bigint NOT NULL CHECK(bonus >= 0 AND bonus < subtotal AND bonus <= floor(eligible_total::numeric * spend_percent / 100)),
 note text NOT NULL DEFAULT '', manager_note text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,request_key)
);
CREATE INDEX ON public.loyalty_orders(user_id,created_at DESC);
CREATE TABLE public.loyalty_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.loyalty_accounts(user_id),
 actor_id uuid NOT NULL REFERENCES auth.users(id), order_id uuid REFERENCES public.loyalty_orders(id),
 kind text NOT NULL, amount bigint NOT NULL DEFAULT 0, reserved_delta bigint NOT NULL DEFAULT 0,
 reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 2000),
 reference text UNIQUE, request_key uuid UNIQUE, metadata jsonb NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.loyalty_events(user_id,created_at DESC);
CREATE FUNCTION public.loyalty_immutable_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Loyalty history is append-only'; END; $$;
CREATE TRIGGER loyalty_events_immutable BEFORE UPDATE OR DELETE ON public.loyalty_events FOR EACH ROW EXECUTE FUNCTION public.loyalty_immutable_event();
-- Server-only access. Customer-editable profile fields never grant bonus privileges.
ALTER TABLE public.loyalty_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.loyalty_settings,public.loyalty_accounts,public.loyalty_orders,public.loyalty_events FROM anon,authenticated;
GRANT ALL ON public.loyalty_settings,public.loyalty_accounts,public.loyalty_orders,public.loyalty_events TO service_role;
COMMIT;
