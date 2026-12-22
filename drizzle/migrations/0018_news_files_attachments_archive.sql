ALTER TABLE public.news_posts
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cover_image_path text,
  ADD COLUMN IF NOT EXISTS import_source text;

COMMENT ON COLUMN public.news_posts.attachments IS 'Files of the post in the private bucket news-files: [{path, label, mime_type, size, name, kind}] with kind = attachment (listed under the text) or inline (referenced in content as asset:<name>)';
COMMENT ON COLUMN public.news_posts.cover_image_path IS 'Cover image for lists, as a path in the private bucket news-files (signed on read)';
COMMENT ON COLUMN public.news_posts.import_source IS 'Set for imported posts (e.g. broker-admin); such posts never count as new or unread';

CREATE INDEX IF NOT EXISTS idx_news_posts_published_at_id ON public.news_posts (published_at DESC NULLS LAST, id);

CREATE OR REPLACE FUNCTION public.news_file_post_id(_name text)
RETURNS uuid
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN split_part(_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN split_part(_name, '/', 1)::uuid
  END
$$;

CREATE POLICY "Read news files of visible posts" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'news-files' AND public.can_view_news(public.news_file_post_id(name), auth.uid()));

CREATE POLICY "Superadmins upload news files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'news-files' AND public.has_role(auth.uid(), 'superadmin'::public.app_role));

CREATE POLICY "Superadmins update news files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'news-files' AND public.has_role(auth.uid(), 'superadmin'::public.app_role))
  WITH CHECK (bucket_id = 'news-files' AND public.has_role(auth.uid(), 'superadmin'::public.app_role));

CREATE POLICY "Superadmins delete news files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'news-files' AND public.has_role(auth.uid(), 'superadmin'::public.app_role));

CREATE OR REPLACE FUNCTION public.news_archive_facets()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'months', COALESCE((SELECT jsonb_agg(m ORDER BY m DESC) FROM (
        SELECT DISTINCT to_char(COALESCE(published_at, created_at) AT TIME ZONE 'Europe/Zurich', 'YYYY-MM') AS m
        FROM public.news_posts WHERE published) s), '[]'::jsonb),
    'tags', COALESCE((SELECT jsonb_agg(t ORDER BY t) FROM (
        SELECT DISTINCT unnest(tags) AS t FROM public.news_posts WHERE published) s), '[]'::jsonb)
  )
$$;

REVOKE ALL ON FUNCTION public.news_archive_facets() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.news_archive_facets() TO authenticated, service_role;