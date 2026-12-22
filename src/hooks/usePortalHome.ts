import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { NewsCardData } from "@/components/news/NewsCard";

/** Latest published news the user may see (without the imported archive), plus which of them the user has already opened. */
export function usePortalNews(userId?: string) {
  return useQuery({
    queryKey: ["portal-home-news", userId],
    enabled: !!userId,
    staleTime: 0,
    queryFn: async (): Promise<{ posts: NewsCardData[]; viewedIds: string[] }> => {
      const { data: posts, error } = await supabase
        .from("news_posts" as any)
        .select("id, title, slug, excerpt, cover_image_url, cover_video_url, tags, published_at, created_at, is_important, is_highlight, news_categories(name, color)")
        .eq("published", true)
        .is("import_source", null) // imported archive posts never count as new or unread
        .order("published_at", { ascending: false })
        .limit(30) as any;
      if (error) throw error;
      const ids = (posts || []).map((p: any) => p.id);
      if (!ids.length) return { posts: [], viewedIds: [] };
      const [{ data: likes }, { data: comments }, { data: views }, { data: mine }] = await Promise.all([
        supabase.from("news_likes" as any).select("post_id").in("post_id", ids) as any,
        supabase.from("news_comments" as any).select("post_id").in("post_id", ids).eq("hidden", false) as any,
        supabase.from("news_views" as any).select("post_id").in("post_id", ids) as any,
        supabase.from("news_views" as any).select("post_id").in("post_id", ids).eq("user_id", userId) as any,
      ]);
      const tally = (rows: any[]) => {
        const m: Record<string, number> = {};
        (rows || []).forEach((r: any) => { m[r.post_id] = (m[r.post_id] || 0) + 1; });
        return m;
      };
      const lc = tally(likes), cc = tally(comments), vc = tally(views);
      return {
        posts: (posts || []).map((p: any): NewsCardData => ({
          ...p, category: p.news_categories,
          _count: { likes: lc[p.id] || 0, comments: cc[p.id] || 0, views: vc[p.id] || 0 },
        })),
        viewedIds: Array.from(new Set<string>((mine || []).map((r: any) => r.post_id))),
      };
    },
  });
}
