import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";
import PortalShell, { portalContainer } from "@/components/portal/PortalShell";
import PortalPageHeader from "@/components/portal/PortalPageHeader";
import { portalCard, portalChip, portalInput, portalSectionTitle } from "@/components/portal/portalStyles";

import { Search, Filter, Calendar, MapPin, ArrowRight } from "lucide-react";
import { NewsCard, NewsCardData } from "@/components/news/NewsCard";
import { UrgentNewsBanner } from "@/components/news/UrgentNewsBanner";
import { ImportantNewsModal } from "@/components/news/ImportantNewsModal";

const PortalNews = () => {
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [monthFilter, setMonthFilter] = useState<string>("");

  const { data: categories } = useQuery({
    queryKey: ["news-categories"],
    queryFn: async () => {
      const { data } = await supabase.from("news_categories" as any).select("*").order("sort_order") as any;
      return data || [];
    },
  });

  const { data: news } = useQuery({
    queryKey: ["portal-news-all"],
    enabled: !!user,
    queryFn: async () => {
      const { data: posts } = await supabase
        .from("news_posts" as any)
        .select("id, title, slug, excerpt, cover_image_url, tags, published_at, created_at, is_important, is_highlight, category_id, news_categories(name, color)")
        .eq("published", true)
        .order("published_at", { ascending: false }) as any;

      const ids = (posts || []).map((p: any) => p.id);
      if (!ids.length) return [];

      const [{ data: likes }, { data: comments }, { data: views }] = await Promise.all([
        supabase.from("news_likes" as any).select("post_id").in("post_id", ids) as any,
        supabase.from("news_comments" as any).select("post_id").in("post_id", ids).eq("hidden", false) as any,
        supabase.from("news_views" as any).select("post_id").in("post_id", ids) as any,
      ]);

      const tally = (rows: any[]) => {
        const m: Record<string, number> = {};
        (rows || []).forEach((r: any) => { m[r.post_id] = (m[r.post_id] || 0) + 1; });
        return m;
      };
      const lc = tally(likes), cc = tally(comments), vc = tally(views);

      return (posts || []).map((p: any): NewsCardData => ({
        ...p,
        category: p.news_categories,
        _count: { likes: lc[p.id] || 0, comments: cc[p.id] || 0, views: vc[p.id] || 0 },
      }));
    },
  });

  const { data: upcomingEvents } = useQuery({
    queryKey: ["portal-news-upcoming-events"],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("events" as any)
        .select("id, title, slug, start_at, location, cover_image_url, news_categories(name, color)")
        .eq("published", true)
        .gte("start_at", new Date().toISOString())
        .order("start_at", { ascending: true })
        .limit(5) as any;
      return data || [];
    },
  });

  const allTags = useMemo(() => {
    const s = new Set<string>();
    news?.forEach((n) => n.tags?.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [news]);

  const months = useMemo(() => {
    const set = new Set<string>();
    (news || []).forEach((n: any) => {
      const iso = n.published_at || n.created_at;
      if (!iso) return;
      const d = new Date(iso);
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    });
    return Array.from(set).sort().reverse();
  }, [news]);

  const filtered = useMemo(() => {
    return (news || []).filter((n) => {
      if (activeCategory && (n as any).category_id !== activeCategory) return false;
      if (activeTag && !n.tags?.includes(activeTag)) return false;
      if (monthFilter) {
        const iso = (n as any).published_at || (n as any).created_at;
        if (!iso) return false;
        const d = new Date(iso);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        if (ym !== monthFilter) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        return n.title.toLowerCase().includes(q) || n.excerpt?.toLowerCase().includes(q);
      }
      return true;
    });
  }, [news, activeCategory, activeTag, search, monthFilter]);

  const highlight = filtered.find((n) => n.is_highlight) || filtered[0];
  const rest = filtered.filter((n) => n.id !== highlight?.id);

  if (loading || !user) return <PortalShell>{null}</PortalShell>;

  return (
    <PortalShell>
      <ImportantNewsModal />
      <UrgentNewsBanner />
      <PortalPageHeader overline="News" title="Aktuelle" accent="News" subtitle="Hier liest du, was bei SSM Partner gerade läuft." />

      <div className={`${portalContainer} py-8 md:py-10`}>
        {upcomingEvents && upcomingEvents.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center justify-between mb-3">
              <h2 className={portalSectionTitle}>Kommende <span className="text-portal-sage">Events</span></h2>
              <Link to="/portal/events" className="text-sm font-medium text-primary inline-flex items-center gap-1 hover:underline">
                Alle Events <ArrowRight size={12} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {upcomingEvents.map((e: any) => {
                const start = new Date(e.start_at);
                return (
                  <Link key={e.id} to="/portal/events" className={`group flex items-center gap-3 p-3 ${portalCard}`}>
                    <div className="w-12 h-12 rounded-xl bg-primary/10 shrink-0 flex flex-col items-center justify-center text-primary">
                      <span className="text-[10px] font-semibold uppercase leading-none">{start.toLocaleDateString("de-CH", { month: "short" })}</span>
                      <span className="text-lg font-bold leading-none mt-0.5">{start.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">{e.title}</p>
                      <p className="text-[11px] text-muted-foreground truncate inline-flex items-center gap-1">
                        {start.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })}
                        {e.location && <><span>·</span><MapPin size={10} />{e.location}</>}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter bar */}
        <div className="mb-8 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="News durchsuchen"
              aria-label="News durchsuchen"
              className={`${portalInput} pl-11`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveCategory(null)}
              className={portalChip(!activeCategory)}
            >
              Alle Kategorien
            </button>
            {categories?.map((cat: any) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={portalChip(activeCategory === cat.id)}
              >
                {cat.name}
              </button>
            ))}
            <div className="ml-auto inline-flex items-center gap-2">
              <Calendar size={14} className="text-muted-foreground" />
              <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} aria-label="Monat" className="h-10 rounded-[10px] border bg-card px-3 text-sm text-portal-green">
                <option value="">Alle Monate</option>
                {months.map((m) => {
                  const [y, mm] = m.split("-");
                  const label = new Date(Number(y), Number(mm) - 1, 1).toLocaleDateString("de-CH", { month: "long", year: "numeric" });
                  return <option key={m} value={m}>{label}</option>;
                })}
              </select>
            </div>
          </div>
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center">
              <Filter size={14} className="text-muted-foreground" />
              {activeTag && (
                <button onClick={() => setActiveTag(null)} className="text-xs text-primary underline">
                  Tag-Filter zurücksetzen
                </button>
              )}
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setActiveTag(tag === activeTag ? null : tag)}
                  className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                    activeTag === tag ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className={`${portalCard} py-16 text-center text-muted-foreground`}>Keine News gefunden.</div>
        ) : (
          <>
            {highlight && (
              <div className="mb-10">
                <NewsCard news={highlight} variant="highlight" />
              </div>
            )}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rest.map((n) => (
                  <NewsCard key={n.id} news={n} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PortalShell>
  );
};

export default PortalNews;