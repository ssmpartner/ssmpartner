import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight, BarChart3, BookOpen, Calculator, CalendarCheck, CalendarDays, Check, ExternalLink, Globe, ListChecks, Loader2,
  Newspaper, Pin, Settings2, Shield, UserCircle, Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { UrgentNewsBanner } from "@/components/news/UrgentNewsBanner";
import { ImportantNewsModal } from "@/components/news/ImportantNewsModal";
import { NewsCard } from "@/components/news/NewsCard";
import PortalShell, { portalContainer } from "@/components/portal/PortalShell";
import { DocumentPreviewDialog, FileBadge } from "@/components/portal/DocumentBrowser";
import { SortableList } from "@/components/admin/ui/SortableList";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePortalNews } from "@/hooks/usePortalHome";
import { buildTasks, firstName, greeting, longDate, orderApps, registrationOpen, roleLabel, unreadNews, type AppFavorite } from "@/lib/portalHome";
import { downloadDocument, isPdf, type PortalDocument } from "@/lib/portalDocuments";
import pattern from "@/assets/ssm-structure-pattern.png";

type PortalApp = { key: string; name: string; description: string; icon: React.ReactNode; url?: string; project?: any };

const projectMeta: Record<string, { icon: React.ReactNode; description: string }> = {
  "ssm-partner": { icon: <Shield className="h-5 w-5" />, description: "Website & CMS verwalten" },
  "ssm-recruit": { icon: <Users className="h-5 w-5" />, description: "Recruiting & Lead-Management" },
  "ssm-cockpit": { icon: <BarChart3 className="h-5 w-5" />, description: "Vertriebssteuerung & Analysen" },
};

const externalApps: PortalApp[] = [
  { key: "ext:brokeradmin", name: "BrokerAdmin", description: "Kunden & Lead-Management", url: "https://brokeradmin.ch/login", icon: <Users className="h-5 w-5" /> },
  { key: "ext:academy", name: "SSM Academy", description: "Das Digitale Lernprogramm", url: "https://academy.ssmpartner.ch/login", icon: <BookOpen className="h-5 w-5" /> },
  { key: "ext:wiki", name: "SSM Wiki", description: "Die Wissensdatenbank", url: "https://wiki.ssmpartner.ch/xwiki/bin/login/XWiki/XWikiLogin?xredirect=%2Fxwiki%2Fbin%2Fview%2FMain%2F", icon: <Globe className="h-5 w-5" /> },
  { key: "ext:vorsorge", name: "SSM Vorsorge", description: "Vorsorge Rechner", url: "https://ssm-vorsorge.ch/login", icon: <Calculator className="h-5 w-5" /> },
  { key: "ext:abacus", name: "Abacus", description: "Mein Personaldossier", url: "https://ssm.arcon.ch:20516/oauth/oauth2/v1/auth?response_type=code&client_id=myabacus&redirect_uri=%2Fportal%2Fmyabacus%2Foauthcb&scope=abacus+abacus.entity+openid+lic.app.any.opt.abaconnect&state=NDMC6HUT7X78B2UY&response_mode=form_post", icon: <UserCircle className="h-5 w-5" /> },
];

const card = "rounded-[18px] bg-white p-5 md:p-6";
const cardTitle = "text-lg font-semibold text-portal-green";
const sage = "text-portal-sage";
const moreLink = "inline-flex items-center gap-1 text-sm font-medium text-portal-green hover:underline";
const badgePos = "rounded-full bg-portal-pos-bg px-2.5 py-0.5 text-xs font-medium text-portal-pos";
const badgeNeg = "rounded-full bg-portal-neg-bg px-2.5 py-0.5 text-xs font-medium text-portal-neg";

/** Choose favourite apps and their order; with nothing ticked every app is shown. */
const AppsCustomizeDialog = ({ open, apps, favorites, userId, onClose }: { open: boolean; apps: PortalApp[]; favorites: AppFavorite[]; userId: string; onClose: () => void }) => {
  const qc = useQueryClient();
  const [items, setItems] = useState<{ id: string; app: PortalApp; on: boolean }[]>([]);
  useEffect(() => {
    if (!open) return;
    const fav = orderApps(apps, favorites);
    const hasFav = favorites.length > 0 && fav !== apps;
    const rest = hasFav ? apps.filter((a) => !fav.includes(a)) : [];
    setItems([...fav.map((app) => ({ id: app.key, app, on: true })), ...rest.map((app) => ({ id: app.key, app, on: false }))]);
  }, [open]);
  const save = useMutation({
    mutationFn: async () => {
      const picked = items.filter((i) => i.on);
      // Everything ticked in the default order means "no favourites": new apps then appear automatically.
      const isDefault = picked.length === apps.length && picked.every((p, i) => p.id === apps[i].key);
      const keep = picked.length && !isDefault ? picked : [];
      // Save the new set first, then remove the rest, so a failed save keeps the old selection.
      if (keep.length) {
        const { error } = await supabase.from("user_app_favorites").upsert(keep.map((p, i) => ({ user_id: userId, app_key: p.id, sort_order: i })), { onConflict: "user_id,app_key" });
        if (error) throw error;
      }
      const drop = favorites.map((f) => f.app_key).filter((k) => !keep.some((p) => p.id === k));
      if (drop.length) {
        const { error } = await supabase.from("user_app_favorites").delete().eq("user_id", userId).in("app_key", drop);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["app-favorites"] }); toast.success("Deine Apps sind gespeichert"); onClose(); },
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Meine Apps anpassen</DialogTitle>
          <DialogDescription>Wähle deine Favoriten und ziehe sie in die gewünschte Reihenfolge. Ohne Auswahl siehst du alle Apps.</DialogDescription>
        </DialogHeader>
        <SortableList items={items} onReorder={setItems} className="max-h-[55vh] space-y-2 overflow-y-auto" renderItem={(it, handle) => (
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-2 py-2">
            {handle}
            <Checkbox checked={it.on} onCheckedChange={(v) => setItems((prev) => prev.map((p) => (p.id === it.id ? { ...p, on: !!v } : p)))} aria-label={it.app.name} />
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-portal-green text-white">{it.app.icon}</span>
            <span className="min-w-0"><span className="block truncate text-sm font-medium text-portal-green">{it.app.name}</span><span className="block truncate text-xs text-portal-sage">{it.app.description}</span></span>
          </label>
        )} />
        <DialogFooter>
          <Button variant="outline" className="h-10" onClick={onClose}>Abbrechen</Button>
          <Button className="h-10" disabled={save.isPending} onClick={() => save.mutate()}>Speichern</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const PortalHome = () => {
  const { user, profile, role } = useAuth();
  const navigate = useNavigate();
  const [redirectingProject, setRedirectingProject] = useState<string | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [preview, setPreview] = useState<PortalDocument | null>(null);
  const now = useMemo(() => new Date(), []);

  const { data: accessibleProjects, isLoading } = useQuery({
    queryKey: ["portal-projects", user?.id],
    enabled: !!user,
    queryFn: async () => {
      // Get user's project access
      const { data: access } = await supabase
        .from("project_access" as any)
        .select("project_id, active, sso_projects(id, project_key, name, api_url, active)")
        .eq("user_id", user!.id)
        .eq("active", true) as any;

      // Also check if user is superadmin (has access to everything)
      const { data: roleData } = await supabase
        .from("user_roles" as any)
        .select("role")
        .eq("user_id", user!.id)
        .single() as any;

      const isSuperadmin = roleData?.role === "superadmin";

      if (isSuperadmin) {
        // Superadmin gets all active projects
        const { data: allProjects } = await supabase
          .from("sso_projects" as any)
          .select("*")
          .eq("active", true)
          .order("created_at") as any;
        return allProjects || [];
      }

      // Regular user: only projects they have access to
      return (access || [])
        .filter((a: any) => a.sso_projects?.active)
        .map((a: any) => a.sso_projects);
    },
  });

  const { data: news } = usePortalNews(user?.id);

  const { data: upcomingEvents = [] } = useQuery({
    queryKey: ["portal-upcoming-events"],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("events" as any).select("id, title, slug, start_at, end_at, location, registration_enabled, registration_deadline").eq("published", true).gte("start_at", new Date().toISOString()).order("start_at").limit(30) as any;
      return (data || []) as any[];
    },
  });

  const { data: registeredIds = [] } = useQuery({
    queryKey: ["my-event-regs", "ids", user?.id],
    enabled: !!user,
    staleTime: 0,
    queryFn: async (): Promise<string[]> => {
      const { data } = await supabase.from("event_registrations" as any).select("event_id").eq("user_id", user!.id) as any;
      return (data || []).map((r: any) => r.event_id as string);
    },
  });

  const { data: favorites = [], isLoading: favoritesLoading } = useQuery({
    queryKey: ["app-favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_app_favorites").select("app_key, sort_order").eq("user_id", user!.id).order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: pinned = [] } = useQuery({
    queryKey: ["pinned-documents", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_document_pins").select("created_at, portal_documents(*)").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(5);
      if (error) throw error;
      return data.map((p) => p.portal_documents).filter(Boolean) as PortalDocument[];
    },
  });

  // Profile chips: the team entry linked to this account, when there is one.
  const { data: member } = useQuery({
    queryKey: ["portal-my-team-member", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("team_members").select("role_de, agencies(name)").eq("user_id", user!.id).limit(1).maybeSingle();
      return data as { role_de: string | null; agencies: { name: string } | null } | null;
    },
  });

  const handleProjectClick = async (project: any) => {
    if (project.project_key === "ssm-partner") {
      navigate("/admin");
      return;
    }

    // For external projects: generate SSO redirect token, then redirect
    if (!project.api_url) {
      toast.error("Keine Projekt-URL konfiguriert");
      return;
    }

    const popup = window.open("about:blank", "_blank");
    setRedirectingProject(project.project_key);

    try {
      const { data, error } = await supabase.functions.invoke("sso-auth", {
        body: { action: "generate_redirect_token", project_key: project.project_key },
      });

      if (error || data?.error) {
        popup?.close();
        throw new Error(data?.error || error?.message || "Token-Generierung fehlgeschlagen");
      }

      const redirectUrl = new URL("/sso-callback", project.api_url);
      redirectUrl.searchParams.set("token", data.token);
      redirectUrl.searchParams.set("project_key", project.project_key);

      if (!popup) {
        throw new Error("Neuer Tab konnte nicht geöffnet werden. Bitte Pop-up-Blocker prüfen.");
      }

      popup.location.replace(redirectUrl.toString());
      popup.opener = null;
    } catch (err: any) {
      popup?.close();
      toast.error(err.message || "SSO-Redirect fehlgeschlagen");
    } finally {
      setRedirectingProject(null);
    }
  };


  const posts = news?.posts ?? [];
  const viewed = useMemo(() => new Set(news?.viewedIds ?? []), [news]);
  const registered = useMemo(() => new Set(registeredIds), [registeredIds]);
  const unread = unreadNews(posts, viewed);
  const tasks = buildTasks({ posts, viewedIds: viewed, events: upcomingEvents, registeredIds: registered, now });
  const nextMine = upcomingEvents.find((e) => registered.has(e.id));

  const allApps: PortalApp[] = [
    ...(accessibleProjects || []).map((project: any): PortalApp => ({
      key: `sso:${project.project_key}`, name: project.name, project,
      description: projectMeta[project.project_key]?.description ?? project.name,
      icon: projectMeta[project.project_key]?.icon ?? <ExternalLink className="h-5 w-5" />,
    })),
    ...externalApps,
  ];
  const apps = orderApps(allApps, favorites);
  const chips = [member?.agencies?.name, member?.role_de, roleLabel(role)].filter(Boolean) as string[];
  const eventDate = (iso: string) => new Date(iso).toLocaleDateString("de-CH", { weekday: "short", day: "numeric", month: "long" });
  const openDoc = async (doc: PortalDocument) => {
    if (isPdf(doc)) return setPreview(doc);
    try { await downloadDocument(doc); } catch (e: any) { toast.error(e.message || "Download fehlgeschlagen"); }
  };
  const tile = "group flex h-full w-full flex-col items-center gap-2 rounded-xl bg-portal-bg px-1.5 py-3 text-center transition-colors hover:bg-portal-olive/30 disabled:cursor-wait disabled:opacity-70";
  const tileIcon = (i: number) => `flex h-11 w-11 items-center justify-center rounded-xl ${["bg-portal-green text-white", "bg-portal-sage text-white", "bg-portal-olive text-portal-green"][i % 3]}`;

  return (
    <>
      <section className="relative overflow-hidden bg-portal-green text-white">
        <img src={pattern} alt="" aria-hidden className="pointer-events-none absolute -right-20 -top-28 w-[560px] max-w-none opacity-[0.16]" />
        <div className={`${portalContainer} relative grid grid-cols-[minmax(0,1fr)] gap-8 pb-12 pt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:pb-14 lg:pt-10`}>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">{longDate(now)}</p>
            <h1 className="mt-3 break-words text-3xl font-semibold leading-tight md:text-5xl">
              {greeting(now)}, <span className="text-portal-olive">{firstName(profile?.display_name, user!.email)}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/80">Schön, dass du da bist. Hier siehst du auf einen Blick, was heute für dich ansteht.</p>
            {chips.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Dein Profil">
                {chips.map((c) => <li key={c} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white">{c}</li>)}
              </ul>
            )}
          </div>
          <div className="rounded-[18px] bg-white p-5 text-portal-green shadow-lg" aria-label="Dein Tag">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-portal-sage">Dein Tag</h2>
            <ul className="mt-3 divide-y">
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-portal-bg"><CalendarCheck className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="text-xs text-portal-sage">Dein nächstes Event</p><p className="truncate text-sm font-medium">{nextMine ? nextMine.title : "Keine Anmeldung"}</p></div>
                {nextMine && <span className="shrink-0 text-xs text-portal-sage">{eventDate(nextMine.start_at)}</span>}
              </li>
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-portal-bg"><ListChecks className="h-4 w-4" /></span>
                <p className="flex-1 text-sm">Offene Aufgaben</p><span className="text-lg font-semibold" data-testid="day-tasks">{tasks.length}</span>
              </li>
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-portal-bg"><Newspaper className="h-4 w-4" /></span>
                <p className="flex-1 text-sm">Neue, ungelesene News</p><span className="text-lg font-semibold" data-testid="day-news">{unread.length}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className={`${portalContainer} grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_360px]`}>
        <div className="space-y-6">
          <section className={card} aria-labelledby="tasks-h">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="tasks-h" className={cardTitle}>Deine <span className={sage}>Aufgaben</span></h2>
              <p className="text-xs text-portal-sage" data-testid="tasks-open">{tasks.length} offen</p>
            </div>
            {tasks.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-portal-sage"><Check className="h-4 w-4 text-portal-pos" />Alles erledigt. Im Moment steht nichts für dich an.</p>
            ) : (
              <ul className="mt-4">
                {tasks.map((t) => (
                  <li key={t.id} className={`flex items-center gap-3.5 px-3.5 py-3.5 ${t.urgent ? "my-1 rounded-xl bg-portal-neg-bg" : "border-b border-border last:border-0"}`}>
                    <span aria-hidden className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border-[1.5px] bg-white ${t.urgent ? "border-portal-neg" : "border-portal-sage/60"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-portal-green">{t.title}</p>
                      <p className={`mt-0.5 truncate text-xs ${t.urgent ? "font-semibold text-portal-neg" : "text-portal-sage"}`}>{t.hint}</p>
                    </div>
                    <Link to={t.to} className="shrink-0 text-sm font-semibold text-portal-green underline underline-offset-4 hover:text-portal-sage">{t.action}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="news-h">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="news-h" className="text-xl font-semibold text-portal-green">Neu für <span className={sage}>dich</span></h2>
              <Link to="/portal/news" className={moreLink}>Alle News<ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            {posts.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {posts.slice(0, 4).map((n) => (
                  <div key={n.id} className="relative">
                    <NewsCard news={n} />
                    {!viewed.has(n.id) && <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-portal-pos shadow"><span className="h-2 w-2 rounded-full bg-portal-pos" />Neu</span>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[18px] bg-white p-10 text-center"><Newspaper className="mx-auto mb-3 h-8 w-8 text-portal-sage" /><p className="text-sm text-portal-sage">Noch keine News veröffentlicht.</p></div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className={card} aria-labelledby="apps-h">
            <div className="flex items-center justify-between">
              <h2 id="apps-h" className={cardTitle}>Meine <span className={sage}>Apps</span></h2>
              <button className="text-sm font-semibold text-portal-green underline underline-offset-4 hover:text-portal-sage disabled:opacity-50" disabled={isLoading || favoritesLoading} onClick={() => setCustomizing(true)}>Anpassen</button>
            </div>
            {isLoading ? <div className="mt-3 h-40 animate-pulse rounded-xl bg-portal-bg" /> : (
              <ul className="mt-4 grid grid-cols-3 gap-2">
                {apps.map((app, i) => (
                  <li key={app.key}>
                    {app.project ? (
                      <button className={tile} title={app.description} disabled={redirectingProject === app.project.project_key} onClick={() => handleProjectClick(app.project)}>
                        <span className={tileIcon(i)}>{redirectingProject === app.project.project_key ? <Loader2 className="h-5 w-5 animate-spin" /> : app.icon}</span>
                        <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-portal-green">{app.name}</span>
                      </button>
                    ) : (
                      <a className={tile} title={app.description} href={app.url} target="_blank" rel="noopener noreferrer">
                        <span className={tileIcon(i)}>{app.icon}</span>
                        <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-portal-green">{app.name}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {!isLoading && accessibleProjects?.length === 0 && (
              <p className="mt-3 text-xs text-portal-sage">Dir wurden noch keine internen Projekte zugewiesen. Wende dich an einen Administrator.</p>
            )}
          </section>

          <section className={card} aria-labelledby="pins-h">
            <div className="flex items-center justify-between">
              <h2 id="pins-h" className={cardTitle}>Meine <span className={sage}>Dokumente</span></h2>
              <Link to="/portal/dokumente" className={moreLink}>Alle Dokumente<ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            {pinned.length === 0 ? (
              <p className="mt-3 flex items-start gap-2 text-sm text-portal-sage"><Pin className="mt-0.5 h-4 w-4 shrink-0" />Hefte in der Dokumentenablage an, was du oft brauchst.</p>
            ) : (
              <ul className="mt-3 space-y-1">
                {pinned.map((d) => (
                  <li key={d.id}><button onClick={() => openDoc(d)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-portal-bg">
                    <FileBadge doc={d} /><span className="min-w-0"><span className="block truncate text-sm font-medium text-portal-green">{d.title}</span><span className="block truncate text-xs text-portal-sage">{d.company}</span></span>
                  </button></li>
                ))}
              </ul>
            )}
          </section>

          <section className={card} aria-labelledby="events-h">
            <div className="flex items-center justify-between">
              <h2 id="events-h" className={cardTitle}>Deine <span className={sage}>Events</span></h2>
              <Link to="/portal/events" className={moreLink}>Alle Events<ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            {upcomingEvents.length === 0 ? <p className="mt-3 text-sm text-portal-sage">Keine bevorstehenden Events.</p> : (
              <ul className="mt-3 space-y-1">
                {upcomingEvents.slice(0, 3).map((e) => {
                  const start = new Date(e.start_at);
                  return (
                    <li key={e.id}><Link to="/portal/events" className="flex items-center gap-3 rounded-xl p-2 hover:bg-portal-bg">
                      <span className="w-12 shrink-0 rounded-xl bg-portal-green py-1.5 text-center text-white">
                        <span className="block text-[10px] font-semibold uppercase text-portal-olive">{start.toLocaleDateString("de-CH", { month: "short" })}</span>
                        <span className="block text-lg font-semibold leading-none">{start.getDate()}</span>
                      </span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-portal-green">{e.title}</span><span className="block truncate text-xs text-portal-sage">{[start.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }) + " Uhr", e.location].filter(Boolean).join(" · ")}</span></span>
                      {registered.has(e.id) ? <span className={badgePos}>Angemeldet</span>
                        : registrationOpen(e, now) ? <span className={badgeNeg}>Offen</span>
                        : <span className="rounded-full bg-portal-bg px-2.5 py-0.5 text-xs text-portal-sage">Ohne Anmeldung</span>}
                    </Link></li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <AppsCustomizeDialog open={customizing} apps={allApps} favorites={favorites} userId={user!.id} onClose={() => setCustomizing(false)} />
      <DocumentPreviewDialog doc={preview} onClose={() => setPreview(null)} />
    </>
  );
};

const Portal = () => (
  <PortalShell>
    <ImportantNewsModal />
    <UrgentNewsBanner />
    <PortalHome />
  </PortalShell>
);

export default Portal;
