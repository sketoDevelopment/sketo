BEGIN;
ALTER TABLE public.catalog_promotion_settings
 ADD COLUMN featured_enabled boolean NOT NULL DEFAULT true,
 ADD COLUMN featured_key text,
 ADD COLUMN featured_period text NOT NULL DEFAULT 'week' CHECK(featured_period IN ('day','week')),
 ADD COLUMN banner_starts_at timestamptz,
 ADD COLUMN banner_ends_at timestamptz,
 ADD COLUMN featured_starts_at timestamptz,
 ADD COLUMN featured_ends_at timestamptz,
 ADD CONSTRAINT banner_date_order CHECK(banner_ends_at IS NULL OR banner_starts_at IS NULL OR banner_ends_at>banner_starts_at),
 ADD CONSTRAINT featured_date_order CHECK(featured_ends_at IS NULL OR featured_starts_at IS NULL OR featured_ends_at>featured_starts_at);
COMMIT;
