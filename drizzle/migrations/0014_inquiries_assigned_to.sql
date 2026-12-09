ALTER TABLE public.inquiries ADD COLUMN IF NOT EXISTS assigned_to uuid NULL;
COMMENT ON COLUMN public.inquiries.assigned_to IS 'CMS user responsible for this inquiry (Postfach "Zuständig")';