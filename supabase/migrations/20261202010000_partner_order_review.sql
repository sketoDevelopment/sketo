BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.loyalty_orders ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
ALTER TABLE public.loyalty_orders DROP CONSTRAINT IF EXISTS loyalty_orders_status_check;
ALTER TABLE public.loyalty_orders ADD CONSTRAINT loyalty_orders_status_check CHECK(status IN ('pending','awaiting_customer','confirmed','rejected','cancelled','refunded'));
ALTER TABLE public.loyalty_orders DROP CONSTRAINT IF EXISTS loyalty_orders_subtotal_check;
ALTER TABLE public.loyalty_orders ADD CONSTRAINT loyalty_orders_subtotal_check CHECK(subtotal >= 0 AND subtotal <= 9000000000000);
-- PostgreSQL gives multi-column CHECK expressions a table-level generated name.
ALTER TABLE public.loyalty_orders DROP CONSTRAINT IF EXISTS loyalty_orders_check1;
ALTER TABLE public.loyalty_orders DROP CONSTRAINT IF EXISTS loyalty_orders_bonus_check;
ALTER TABLE public.loyalty_orders ADD CONSTRAINT loyalty_orders_bonus_check CHECK(bonus >= 0 AND (bonus = 0 OR bonus < subtotal) AND bonus <= floor(eligible_total::numeric * spend_percent / 100));
COMMIT;
