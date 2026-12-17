CREATE TABLE public.document_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'folder',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_categories TO authenticated;
GRANT ALL ON public.document_categories TO service_role;
ALTER TABLE public.document_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read document categories" ON public.document_categories FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IS NOT NULL);
CREATE POLICY "Admins insert document categories" ON public.document_categories FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins update document categories" ON public.document_categories FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins delete document categories" ON public.document_categories FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.portal_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  file_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text,
  size bigint,
  category_id uuid REFERENCES public.document_categories(id) ON DELETE SET NULL,
  company text NOT NULL DEFAULT 'SSM Partner AG',
  created_by uuid,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portal_documents_category_id_idx ON public.portal_documents (category_id);
CREATE INDEX portal_documents_created_at_idx ON public.portal_documents (created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portal_documents TO authenticated;
GRANT ALL ON public.portal_documents TO service_role;
ALTER TABLE public.portal_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read portal documents" ON public.portal_documents FOR SELECT TO authenticated
  USING (public.get_user_role(auth.uid()) IS NOT NULL);
CREATE POLICY "Admins insert portal documents" ON public.portal_documents FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins update portal documents" ON public.portal_documents FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins delete portal documents" ON public.portal_documents FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.user_document_pins (
  user_id uuid NOT NULL,
  document_id uuid NOT NULL REFERENCES public.portal_documents(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, document_id)
);
CREATE INDEX user_document_pins_document_id_idx ON public.user_document_pins (document_id);
GRANT SELECT, INSERT, DELETE ON public.user_document_pins TO authenticated;
GRANT ALL ON public.user_document_pins TO service_role;
ALTER TABLE public.user_document_pins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own document pins" ON public.user_document_pins FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own document pins" ON public.user_document_pins FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own document pins" ON public.user_document_pins FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.user_app_favorites (
  user_id uuid NOT NULL,
  app_key text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, app_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_app_favorites TO authenticated;
GRANT ALL ON public.user_app_favorites TO service_role;
ALTER TABLE public.user_app_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own app favorites" ON public.user_app_favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own app favorites" ON public.user_app_favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own app favorites" ON public.user_app_favorites FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own app favorites" ON public.user_app_favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER trg_archive_delete BEFORE DELETE ON public.portal_documents FOR EACH ROW EXECUTE FUNCTION public.archive_deleted_row();
CREATE TRIGGER trg_archive_delete BEFORE DELETE ON public.document_categories FOR EACH ROW EXECUTE FUNCTION public.archive_deleted_row();

CREATE POLICY "Staff read portal documents files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'portal-documents' AND public.get_user_role(auth.uid()) IS NOT NULL);
CREATE POLICY "Admins upload portal documents files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portal-documents' AND (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role)));
CREATE POLICY "Admins delete portal documents files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portal-documents' AND (public.has_role(auth.uid(), 'superadmin'::public.app_role) OR public.has_role(auth.uid(), 'admin'::public.app_role)));

INSERT INTO public.document_categories (name, icon, sort_order) VALUES
  ('Beratungsprotokolle', 'clipboard', 0),
  ('SSM Academy', 'graduation', 1),
  ('Vorlagen', 'template', 2),
  ('Reglemente', 'gavel', 3),
  ('Events', 'calendar', 4),
  ('Visana', 'shield', 5),
  ('Agentur', 'building', 6);