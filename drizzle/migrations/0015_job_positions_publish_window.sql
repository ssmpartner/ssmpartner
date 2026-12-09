ALTER TABLE public.job_positions ADD COLUMN IF NOT EXISTS publish_from timestamptz NULL;
ALTER TABLE public.job_positions ADD COLUMN IF NOT EXISTS publish_until timestamptz NULL;