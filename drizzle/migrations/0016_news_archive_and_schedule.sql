ALTER TABLE public.news_posts ADD COLUMN IF NOT EXISTS archived_at timestamptz NULL;

CREATE OR REPLACE FUNCTION public.can_view_news(_post_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_visibility text;
  v_published boolean;
  v_published_at timestamptz;
  v_archived_at timestamptz;
  v_user_role app_role;
  v_user_agency uuid;
BEGIN
  SELECT visibility, published, published_at, archived_at INTO v_visibility, v_published, v_published_at, v_archived_at FROM public.news_posts WHERE id = _post_id;
  IF v_visibility IS NULL THEN RETURN false; END IF;
  IF has_role(_user_id, 'superadmin') THEN RETURN true; END IF;
  IF NOT v_published THEN RETURN false; END IF;
  IF v_archived_at IS NOT NULL THEN RETURN false; END IF;
  IF v_published_at IS NOT NULL AND v_published_at > now() THEN RETURN false; END IF;
  IF v_visibility = 'all' THEN RETURN true; END IF;

  SELECT role INTO v_user_role FROM public.user_roles WHERE user_id = _user_id LIMIT 1;
  SELECT agency_id INTO v_user_agency FROM public.team_members WHERE user_id = _user_id LIMIT 1;

  IF v_visibility IN ('roles','mixed') THEN
    IF EXISTS (SELECT 1 FROM public.news_visibility_roles WHERE post_id = _post_id AND role = v_user_role) THEN
      RETURN true;
    END IF;
  END IF;
  IF v_visibility IN ('agencies','mixed') THEN
    IF v_user_agency IS NOT NULL AND EXISTS (SELECT 1 FROM public.news_visibility_agencies WHERE post_id = _post_id AND agency_id = v_user_agency) THEN
      RETURN true;
    END IF;
  END IF;
  RETURN false;
END;
$function$;