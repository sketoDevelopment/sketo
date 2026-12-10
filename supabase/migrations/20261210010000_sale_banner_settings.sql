BEGIN;
CREATE TABLE public.catalog_promotion_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 banner_enabled boolean NOT NULL DEFAULT true,
 updated_by uuid REFERENCES auth.users(id),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.catalog_promotion_settings(id) VALUES(true);
ALTER TABLE public.catalog_promotion_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.catalog_promotion_settings FROM anon,authenticated;
COMMIT;
