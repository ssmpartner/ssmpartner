import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { NewsCardData } from "@/components/news/NewsCard";
import { monthRange, NEWS_COVER_TTL, searchFilter, signNewsFiles } from "@/lib/newsContent";

export type NewsArchiveFilter = { q: string; categoryId: string | null; tag: string | null; month: string };
const FIRST_PAGE = 13; // one highlight plus four rows of three
const PAGE = 12;

const tally = (rows: any[] | null) => {
  const m: Record<string, number> = {};
  (rows || []).forEach((r) => { m[r.post_id] = (m[r.post_id] || 0) + 1; });
  return m;
};

/** One page of the archive; search and filters run in the database, counts and covers only for this page. */
async function fetchPage(filter: NewsArchiveFilter, offset: number): Promise<{ items: NewsCardData[]; next?: number }> {
  const limit = offset === 0 ? FIRST_PAGE : PAGE;
  let query = supabase
    .from("news_posts")
    .select("id, title, slug, excerpt, cover_image_url, cover_image_path, tags, published_at, created_at, is_important, is_highlight, category_id, news_categories(name, color)")
    .eq("published", true);
  if (filter.categoryId) query = query.eq("category_id", filter.categoryId);
  if (filter.tag) query = query.contains("tags", [filter.tag]);
  const range = monthRange(filter.month);
  if (range) query = query.gte("published_at", range.from).lt("published_at", range.to);
  const search = searchFilter(filter.q);
  if (search) query = query.or(search);
  const { data: posts, error } = await query
    .order("published_at", { ascending: false, nullsFirst: false }).order("id")
    .range(offset, offset + limit - 1);
  if (error) throw error;
  const ids = (posts ?? []).map((p) => p.id);
  if (!ids.length) return { items: [] };

  const coverPaths = (posts ?? []).filter((p) => !p.cover_image_url && p.cover_image_path).map((p) => p.cover_image_path as string);
  const [{ data: likes }, { data: comments }, { data: views }, covers] = await Promise.all([
    supabase.from("news_likes").select("post_id").in("post_id", ids),
    supabase.from("news_comments").select("post_id").in("post_id", ids).eq("hidden", false),
    supabase.from("news_views").select("post_id").in("post_id", ids),
    signNewsFiles(coverPaths, NEWS_COVER_TTL).catch(() => ({} as Record<string, string>)),
  ]);
  const lc = tally(likes), cc = tally(comments), vc = tally(views);
  return {
    items: (posts ?? []).map((p: any): NewsCardData => ({
      ...p,
      cover_image_url: p.cover_image_url || (p.cover_image_path ? covers[p.cover_image_path] ?? null : null),
      category: p.news_categories,
      _count: { likes: lc[p.id] || 0, comments: cc[p.id] || 0, views: vc[p.id] || 0 },
    })),
    next: ids.length === limit ? offset + ids.length : undefined,
  };
}

export function usePortalNewsArchive(filter: NewsArchiveFilter, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ["portal-news-archive", filter],
    enabled,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchPage(filter, pageParam),
    getNextPageParam: (last) => last.next,
    placeholderData: keepPreviousData,
  });
}

/** Months and tags of the whole archive the user may see (one small request, no post rows). */
export function useNewsArchiveFacets(enabled: boolean) {
  return useQuery({
    queryKey: ["portal-news-facets"],
    enabled,
    queryFn: async (): Promise<{ months: string[]; tags: string[] }> => {
      const { data, error } = await supabase.rpc("news_archive_facets");
      if (error) throw error;
      const d = (data ?? {}) as any;
      return { months: d.months ?? [], tags: d.tags ?? [] };
    },
  });
}
