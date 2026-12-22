import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, FileText, Loader2, LogOut, Newspaper, Search, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { usePortalNews } from "@/hooks/usePortalHome";
import { initials, roleLabel, unreadNews } from "@/lib/portalHome";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import logoWhite from "@/assets/SSM_logo-white.png";
import logoGreen from "@/assets/ssm-logo-green.png";

const NAV = [
  { to: "/portal", label: "Start", end: true },
  { to: "/portal/news", label: "News" },
  { to: "/portal/events", label: "Events" },
  { to: "/portal/dokumente", label: "Dokumente" },
  { to: "/portal/organigramm", label: "Organigramm" },
  { to: "/portal/starterbrief", label: "Starterbrief" },
];

/** Content width and side spacing shared by the top bar, the page head and the page content. */
export const portalContainer = "mx-auto w-full max-w-[1240px] px-4 md:px-10";

const like = (q: string) => `%${q.replace(/[%_,()]/g, " ").trim()}%`;

/** Search across news, documents and people. */
const PortalSearch = () => {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 250); return () => clearTimeout(t); }, [text]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const { data, isFetching } = useQuery({
    queryKey: ["portal-search", q],
    enabled: q.length >= 2,
    queryFn: async () => {
      const [news, docs, people] = await Promise.all([
        supabase.from("news_posts").select("id, title, slug").eq("published", true).ilike("title", like(q)).order("published_at", { ascending: false }).limit(5),
        supabase.from("portal_documents").select("id, title, file_name").or(`title.ilike.${like(q)},file_name.ilike.${like(q)}`).order("created_at", { ascending: false }).limit(5),
        supabase.from("team_members").select("id, name, role_de, email, phone").eq("active", true).ilike("name", like(q)).order("name").limit(5),
      ]);
      return { news: news.data ?? [], docs: docs.data ?? [], people: people.data ?? [] };
    },
  });
  const empty = data && !data.news.length && !data.docs.length && !data.people.length;
  const go = (to: string) => { setOpen(false); setText(""); navigate(to); };
  const head = "px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-portal-sage";
  const row = "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-portal-green hover:bg-portal-bg";
  return (
    <div ref={box} className="relative w-full max-w-[280px]">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
      <input
        type="search" value={text} aria-label="Suche in News, Dokumenten und Personen" placeholder="Personen, News, Tools suchen"
        onChange={(e) => { setText(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="h-11 w-full rounded-[10px] border border-transparent bg-white/[0.12] pl-10 pr-4 text-sm text-white placeholder:text-white/55 focus:border-portal-olive focus:outline-none"
      />
      {open && q.length >= 2 && (
        <div role="listbox" aria-label="Suchergebnisse" className="absolute left-0 right-0 top-[52px] z-50 max-h-[70vh] min-w-[280px] overflow-y-auto rounded-xl border bg-white pb-2 shadow-xl">
          {isFetching && !data ? <p className="flex items-center gap-2 p-4 text-sm text-portal-sage"><Loader2 className="h-4 w-4 animate-spin" />Suche läuft …</p>
            : empty ? <p className="p-4 text-sm text-portal-sage">Nichts gefunden für «{q}».</p> : data && (
              <>
                {data.news.length > 0 && <p className={head}>News</p>}
                {data.news.map((n) => <button key={n.id} className={row} onClick={() => go(`/portal/news/${n.slug}`)}><Newspaper className="h-4 w-4 shrink-0 text-portal-sage" /><span className="truncate">{n.title}</span></button>)}
                {data.docs.length > 0 && <p className={head}>Dokumente</p>}
                {data.docs.map((d) => <button key={d.id} className={row} onClick={() => go(`/portal/dokumente?q=${encodeURIComponent(d.title)}`)}><FileText className="h-4 w-4 shrink-0 text-portal-sage" /><span className="truncate">{d.title}</span></button>)}
                {data.people.length > 0 && <p className={head}>Personen</p>}
                {data.people.map((p) => (
                  <div key={p.id} className="flex items-start gap-2.5 px-3 py-2 text-sm text-portal-green">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-portal-sage" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-portal-sage">{[p.role_de, p.phone].filter(Boolean).join(" · ")}</p>
                      {p.email && <a href={`mailto:${p.email}`} className="block truncate text-xs underline">{p.email}</a>}
                    </div>
                  </div>
                ))}
              </>
            )}
        </div>
      )}
    </div>
  );
};

/** Shared frame of the employee portal: dark green top bar and white footer. */
const PortalShell = ({ children, allowGuest = false }: { children: React.ReactNode; allowGuest?: boolean }) => {
  const { user, profile, role, loading, signOut } = useAuth();
  const { data: news } = usePortalNews(user?.id);
  const unread = useMemo(() => unreadNews(news?.posts ?? [], new Set(news?.viewedIds ?? [])), [news]);

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-portal-bg text-portal-sage">Laden …</div>;
  if (!user && !allowGuest) return <Navigate to="/login" replace />;

  const name = profile?.display_name || user?.email || "";
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? "bg-white/[0.12] font-semibold text-white" : "text-white/80 hover:bg-white/[0.08] hover:text-white"}`;

  return (
    <div className="portal-theme flex min-h-screen flex-col bg-portal-bg font-body text-portal-green">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-portal-green text-white">
        <div className={`${portalContainer} flex h-[68px] items-center gap-3 md:gap-4`}>
          <Link to={user ? "/portal" : "/"} className="mr-1 flex shrink-0 items-center md:mr-3" aria-label={user ? "MySSM Startseite" : "SSM Partner Website"}>
            <img src={logoWhite} alt="SSM Partner" className="h-[30px] w-auto" />
          </Link>
          {!user ? (
            <Link to="/login" className="ml-auto inline-flex h-11 items-center rounded-[10px] bg-white/[0.12] px-4 text-sm font-semibold hover:bg-white/20">Anmelden</Link>
          ) : (
            <>
              <nav aria-label="Portal" className="hidden items-center gap-1 lg:flex">
                {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>{n.label}</NavLink>)}
              </nav>
              <div className="flex min-w-0 flex-1 justify-end"><PortalSearch /></div>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.12] hover:bg-white/20" aria-label={`Ungelesene News: ${unread.length}`}>
                    <Bell className="h-5 w-5" />
                    {unread.length > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-portal-olive px-1 text-[11px] font-semibold leading-none text-portal-green">{unread.length}</span>}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 rounded-2xl p-0">
                  <p className="border-b px-4 py-3 text-sm font-semibold text-portal-green">Ungelesene News</p>
                  {unread.length === 0 ? <p className="px-4 py-4 text-sm text-portal-sage">Du bist auf dem neusten Stand.</p> : (
                    <ul>{unread.slice(0, 5).map((n) => (
                      <li key={n.id}><Link to={`/portal/news/${n.slug}`} className="flex items-start gap-2 px-4 py-2.5 text-sm text-portal-green hover:bg-portal-bg">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.is_important ? "bg-portal-neg" : "bg-portal-pos"}`} /><span className="line-clamp-2">{n.title}</span>
                      </Link></li>
                    ))}</ul>
                  )}
                  <Link to="/portal/news" className="block border-t px-4 py-3 text-sm font-medium text-portal-green hover:underline">Alle News</Link>
                </PopoverContent>
              </Popover>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex shrink-0 items-center gap-2.5 rounded-[10px] py-1 pl-1 pr-1 hover:bg-white/[0.08] xl:pr-2" aria-label="Benutzermenü">
                    {profile?.avatar_url
                      ? <img src={profile.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                      : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-portal-olive text-sm font-semibold text-portal-green">{initials(profile?.display_name, user.email)}</span>}
                    <span className="hidden text-left leading-tight xl:block">
                      <span className="block max-w-[130px] truncate text-sm font-semibold">{name}</span>
                      <span className="block max-w-[130px] truncate text-xs text-white/70">{roleLabel(role) || "—"}</span>
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal"><span className="block truncate font-medium">{name}</span><span className="block truncate text-xs text-muted-foreground">{user.email}</span></DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => signOut()}><LogOut className="mr-2 h-4 w-4" />Abmelden</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
        {user && (
          <nav aria-label="Portal (mobil)" className="flex gap-1 overflow-x-auto border-t border-white/10 px-3 py-2 lg:hidden">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>{n.label}</NavLink>)}
          </nav>
        )}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t bg-white">
        <div className={`${portalContainer} flex items-center justify-between gap-4 py-5`}>
          <p className="text-sm text-portal-sage">SSM Partner AG · Ein Unternehmen der Visana Gruppe</p>
          <img src={logoGreen} alt="SSM Partner" className="h-6 w-auto" />
        </div>
      </footer>
    </div>
  );
};
export default PortalShell;
