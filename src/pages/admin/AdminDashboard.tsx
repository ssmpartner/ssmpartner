import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/admin/ui/PageHeader";
import EmptyState from "@/components/admin/ui/EmptyState";
import { greeting, longDate, relativeTime, changePct } from "@/lib/adminDates";
import {
  Inbox, Users, Briefcase, SearchCheck, ChevronRight, Newspaper, Calendar, AlertCircle,
  FileText, FolderOpen, CheckCircle2, Plus,
} from "lucide-react";

const card = "rounded-xl border border-border bg-card";
const chipPos = "bg-[#D4E5DC] text-[#4F7A5F]";
const chipNeg = "bg-[#F5DDD8] text-[#B23A2D]";
const chip = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold";

async function countSessions(fromIso: string, toIso: string) {
  const sessions = new Set<string>();
  let anon = 0;
  for (let offset = 0; offset < 50000; offset += 1000) {
    const { data, error } = await supabase.from("page_views").select("session_id")
      .gte("created_at", fromIso).lt("created_at", toIso).range(offset, offset + 999);
    if (error || !data?.length) break;
    data.forEach((r) => (r.session_id ? sessions.add(r.session_id) : anon++));
    if (data.length < 1000) break;
  }
  return sessions.size + anon;
}

function useStartData() {
  return useQuery({
    queryKey: ["admin_start"],
    queryFn: async () => {
      const now = new Date();
      const d7 = new Date(now.getTime() - 7 * 864e5).toISOString();
      const d14 = new Date(now.getTime() - 14 * 864e5).toISOString();
      const in7 = new Date(now.getTime() + 7 * 864e5).toISOString();
      const nowIso = now.toISOString();
      const [newInq, unassigned, jobs, gsc, drafts, deadlines, upcoming, news, events, content, team, visitors, prevVisitors] = await Promise.all([
        supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
        supabase.from("inquiries").select("id, name, subject, created_at").eq("status", "new").is("assigned_to", null).order("created_at", { ascending: false }).limit(5),
        supabase.from("job_positions").select("id", { count: "exact", head: true }).eq("active", true),
        supabase.from("gsc_monitor_issues").select("id, message, detected_at", { count: "exact" }).is("resolved_at", null).eq("acknowledged", false).order("detected_at", { ascending: false }).limit(3),
        supabase.from("news_posts").select("id, title, updated_at").eq("published", false).order("updated_at", { ascending: false }).limit(5),
        supabase.from("events").select("id, title, registration_deadline").gte("registration_deadline", nowIso).lte("registration_deadline", in7).order("registration_deadline").limit(5),
        supabase.from("events").select("id, title, start_at, capacity").gte("start_at", nowIso).order("start_at").limit(3),
        supabase.from("news_posts").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(5),
        supabase.from("events").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(5),
        supabase.from("site_content").select("id, page, section_key, updated_at").order("updated_at", { ascending: false }).limit(5),
        supabase.from("team_members").select("id, name, updated_at").order("updated_at", { ascending: false }).limit(5),
        countSessions(d7, nowIso),
        countSessions(d14, d7),
      ]);
      const upcomingIds = (upcoming.data ?? []).map((e) => e.id);
      const regs = upcomingIds.length
        ? (await supabase.from("event_registrations").select("event_id").in("event_id", upcomingIds)).data ?? []
        : [];
      const tally: Record<string, number> = {};
      regs.forEach((r) => (tally[r.event_id] = (tally[r.event_id] ?? 0) + 1));

      type Task = { key: string; icon: React.ElementType; text: string; meta: string; to: string; at: string };
      const tasks: Task[] = [
        ...(unassigned.data ?? []).map((i) => ({ key: "i" + i.id, icon: Inbox, text: `Neue Anfrage von ${i.name}`, meta: `${i.subject || "Ohne Betreff"} · noch niemand zuständig · ${relativeTime(i.created_at)}`, to: `/admin/postfach?id=${i.id}`, at: i.created_at })),
        ...(gsc.data ?? []).map((g: any) => ({ key: "g" + g.id, icon: AlertCircle, text: g.message || "Search-Console-Problem", meta: `Search Console · ${relativeTime(g.detected_at)}`, to: "/admin/auswertung?tab=search-console", at: g.detected_at })),
        ...(deadlines.data ?? []).map((e) => ({ key: "e" + e.id, icon: Calendar, text: `Anmeldeschluss: ${e.title}`, meta: `endet am ${new Date(e.registration_deadline!).toLocaleDateString("de-CH")}`, to: `/admin/events?id=${e.id}`, at: e.registration_deadline! })),
        ...(drafts.data ?? []).map((n) => ({ key: "n" + n.id, icon: Newspaper, text: `News im Entwurf: ${n.title}`, meta: `zuletzt bearbeitet ${relativeTime(n.updated_at)}`, to: `/admin/news/${n.id}`, at: n.updated_at })),
      ].slice(0, 5);

      const recent = [
        ...(news.data ?? []).map((n) => ({ key: "n" + n.id, kind: "News", title: n.title, at: n.updated_at, to: `/admin/news/${n.id}` })),
        ...(events.data ?? []).map((e) => ({ key: "e" + e.id, kind: "Event", title: e.title, at: e.updated_at, to: `/admin/events?id=${e.id}` })),
        ...(content.data ?? []).map((c) => ({ key: "c" + c.id, kind: "Seitentext", title: `${c.page} · ${c.section_key}`, at: c.updated_at, to: `/admin/seiten?seite=${c.page}&tab=texte` })),
        ...(team.data ?? []).map((t) => ({ key: "t" + t.id, kind: "Team", title: t.name, at: t.updated_at, to: "/admin/personen?tab=team" })),
      ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

      return {
        newInquiries: newInq.count ?? 0, jobs: jobs.count ?? 0, gsc: gsc.count ?? 0,
        visitors, prevVisitors, tasks, recent,
        upcoming: (upcoming.data ?? []).map((e) => ({ ...e, registered: tally[e.id] ?? 0 })),
      };
    },
    refetchInterval: 5 * 60 * 1000,
  });
}

const Kpi = ({ label, value, extra, to }: { label: string; value: React.ReactNode; extra?: React.ReactNode; to?: string }) => {
  const inner = (
    <div className={`${card} h-full p-5 ${to ? "transition-colors hover:bg-[hsl(var(--admin-hover))]" : ""}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-3xl font-bold text-foreground">{value}</span>
        {extra}
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
};

const QUICK = [
  { to: "/admin/seiten", icon: FileText, title: "Seiten & Texte", line: "Texte, Bilder und Menü" },
  { to: "/admin/personen", icon: Users, title: "Personen", line: "Team, Konten, Visitenkarten" },
  { to: "/admin/news", icon: Newspaper, title: "News", line: "Beiträge fürs Portal" },
  { to: "/admin/events", icon: Calendar, title: "Events", line: "Anlässe und Anmeldungen" },
  { to: "/admin/mediathek", icon: FolderOpen, title: "Mediathek", line: "Bilder und Dokumente" },
  { to: "/admin/karriere", icon: Briefcase, title: "Karriere", line: "Stellen, Videos, FAQ" },
];

const AdminDashboard = () => {
  const { profile, user } = useAuth();
  const { data, isLoading } = useStartData();
  const firstName = (profile?.display_name || user?.email?.split("@")[0] || "").split(/[\s.]+/)[0];
  const pct = data ? changePct(data.visitors, data.prevVisitors) : null;
  const dash = isLoading ? "…" : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greeting()}${firstName ? ", " + firstName.charAt(0).toUpperCase() + firstName.slice(1) : ""}`}
        subtitle={longDate()}
        actions={<>
          <Button asChild className="h-10"><Link to="/admin/news/neu"><Plus className="mr-1 h-4 w-4" />Neue News</Link></Button>
          <Button asChild variant="outline" className="h-10 bg-card"><Link to="/admin/events?neu=1"><Plus className="mr-1 h-4 w-4" />Neues Event</Link></Button>
        </>}
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Neue Anfragen" value={dash ?? data!.newInquiries} to="/admin/postfach" />
        <Kpi label="Besucher (7 Tage)" value={dash ?? data!.visitors.toLocaleString("de-CH")}
          extra={pct !== null && <span className={`${chip} ${pct >= 0 ? chipPos : chipNeg}`}>{pct >= 0 ? "+" : ""}{pct}% zur Vorwoche</span>} />
        <Kpi label="Offene Stellen" value={dash ?? data!.jobs} to="/admin/karriere?tab=stellen" />
        <Kpi label="Search Console" value={dash ?? data!.gsc} to="/admin/auswertung?tab=search-console"
          extra={data && (data.gsc === 0 ? <span className={`${chip} ${chipPos}`}>Alles gut</span> : <span className={`${chip} ${chipNeg}`}>{data.gsc} offen</span>)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-bold">Offen</h2>
          {data && data.tasks.length === 0 ? (
            <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground"><CheckCircle2 className="h-5 w-5 text-[#4F7A5F]" />Alles erledigt. Schön!</div>
          ) : (
            <ul className="divide-y divide-border">
              {(data?.tasks ?? []).map((t) => (
                <li key={t.key}>
                  <Link to={t.to} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-[hsl(var(--admin-hover))]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--admin-hover))]"><t.icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t.text}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t.meta}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-bold">Schnellzugriff</h2>
          <div className="grid grid-cols-2 gap-3">
            {QUICK.map((q) => (
              <Link key={q.to} to={q.to} className="rounded-lg border border-border p-3 transition-colors hover:bg-[hsl(var(--admin-hover))]">
                <q.icon className="mb-2 h-5 w-5" />
                <p className="text-sm font-semibold">{q.title}</p>
                <p className="truncate text-xs text-muted-foreground">{q.line}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Nächste Events</h2><Link to="/admin/events" className="text-sm text-muted-foreground hover:text-foreground">Alle</Link></div>
          {data && data.upcoming.length === 0 ? <EmptyState icon={Calendar} title="Keine kommenden Events" /> : (
            <ul className="space-y-3">
              {(data?.upcoming ?? []).map((e) => {
                const d = new Date(e.start_at);
                return (
                  <li key={e.id} className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[#324642] text-white">
                      <span className="text-lg font-bold leading-none">{d.getDate()}</span>
                      <span className="text-[11px] uppercase text-[#B3B69C]">{d.toLocaleDateString("de-CH", { month: "short" })}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })} Uhr · Anmeldungen {e.registered}{e.capacity ? `/${e.capacity}` : ""}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-3 font-bold">Zuletzt geändert</h2>
          {data && data.recent.length === 0 ? <EmptyState title="Noch keine Änderungen" /> : (
            <ul className="divide-y divide-border">
              {(data?.recent ?? []).map((r) => (
                <li key={r.key}>
                  <Link to={r.to} className="flex items-center gap-3 py-2.5 hover:text-foreground">
                    <span className={`${chip} bg-[hsl(var(--admin-hover))] text-[#6A7C76]`}>{r.kind}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{r.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(r.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
