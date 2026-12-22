import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import TabHub from "@/components/admin/ui/TabHub";
import StatusChip, { type ContentStatus } from "@/components/admin/ui/StatusChip";
import EmptyState from "@/components/admin/ui/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { newsStatus, VISIBILITY_LABEL, importanceLabel } from "@/lib/newsStatus";
import AdminNews from "../AdminNews";

const Posts = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"alle" | ContentStatus>("alle");
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["admin-news-posts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("news_posts").select("id, title, published, published_at, archived_at, created_at, visibility, is_important, is_urgent_banner, is_highlight, author_id, news_categories(name, color)").order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
  const authorIds = [...new Set(posts.map((p) => p.author_id).filter(Boolean))];
  const { data: authors = {} } = useQuery({
    queryKey: ["news-authors", authorIds.join(",")],
    enabled: authorIds.length > 0,
    queryFn: async () => Object.fromEntries(((await supabase.from("profiles").select("id, display_name").in("id", authorIds)).data ?? []).map((p) => [p.id, p.display_name])),
  });
  const rows = useMemo(() => posts.map((p) => ({ ...p, _status: newsStatus(p) }))
    .filter((p) => status === "alle" || p._status === status)
    .filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase())), [posts, status, q]);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap gap-2 border-b border-border p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="News suchen …" className="h-10 pl-9" />
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as any)}>
          <SelectTrigger className="h-10 w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle Status</SelectItem>
            <SelectItem value="draft">Entwurf</SelectItem>
            <SelectItem value="scheduled">Geplant</SelectItem>
            <SelectItem value="published">Veröffentlicht</SelectItem>
            <SelectItem value="archived">Archiviert</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {isLoading ? <p className="p-6 text-sm text-muted-foreground">Lädt …</p> : !rows.length ? (
        <EmptyState title="Keine News gefunden" description="Passe Suche oder Filter an oder erstelle eine neue News." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3">Titel</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Sichtbarkeit</th>
                <th className="px-4 py-3">Wichtigkeit</th><th className="px-4 py-3">Datum</th><th className="px-4 py-3">Autor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/admin/news/${p.id}`)} className="cursor-pointer border-b border-border last:border-0 hover:bg-[hsl(var(--admin-hover))]">
                  <td className="px-4 py-3">
                    <Link to={`/admin/news/${p.id}`} className="font-semibold text-foreground" onClick={(e) => e.stopPropagation()}>{p.title}</Link>
                    {p.news_categories && <div className="text-xs text-muted-foreground">{p.news_categories.name}</div>}
                  </td>
                  <td className="px-4 py-3"><StatusChip status={p._status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{VISIBILITY_LABEL[p.visibility] ?? p.visibility}</td>
                  <td className="px-4 py-3 text-muted-foreground">{importanceLabel(p)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(p.published_at || p.created_at).toLocaleString("de-CH", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className="px-4 py-3 text-muted-foreground">{(authors as any)[p.author_id] ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const AdminNewsList = () => {
  const [params] = useSearchParams();
  return (
    <TabHub title="News" subtitle="Mitteilungen fürs Portal, mit Lesebestätigung und Statistik"
      actions={<Button asChild className="h-10"><Link to="/admin/news/neu"><Plus className="mr-1 h-4 w-4" />Neue News</Link></Button>}
      tabs={[
        { value: "beitraege", label: "Beiträge", render: () => <Posts /> },
        { value: "kategorien", label: "Kategorien", render: () => <AdminNews only="categories" /> },
        { value: "statistik", label: "Statistik", render: () => <AdminNews only="stats" initialPostId={params.get("post")} /> },
      ]} />
  );
};
export default AdminNewsList;
