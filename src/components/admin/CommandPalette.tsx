import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { ADMIN_NAV, ADMIN_SETTINGS_ITEM } from "@/lib/adminRoutes";
import { ArrowRight, User, Newspaper, Calendar, FileText, Plus } from "lucide-react";

const PAGES = [
  { label: "Seitentexte", to: "/admin/seiten?seite=home&tab=texte" },
  { label: "Titelbilder & Slider", to: "/admin/seiten?seite=home&tab=bilder" },
  { label: "Menü & Navigation", to: "/admin/seiten?seite=menue" },
  { label: "VAG 45 Downloads & Partner", to: "/admin/seiten?seite=vag45&tab=downloads" },
  { label: "Social Links", to: "/admin/settings/social" },
  { label: "SEO pro Seite", to: "/admin/auswertung?tab=seo" },
];
const ACTIONS = [
  { label: "Neue News", to: "/admin/news/neu" },
  { label: "Neues Event", to: "/admin/events?neu=1" },
  { label: "Neue Stelle", to: "/admin/karriere?tab=stellen&neu=1" },
  { label: "Person hinzufügen", to: "/admin/personen?tab=team&neu=1" },
];

const CommandPalette = ({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) => {
  const navigate = useNavigate();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpenChange(!open); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onOpenChange]);

  const { data } = useQuery({
    queryKey: ["admin_command_palette"],
    enabled: open,
    staleTime: 60_000,
    queryFn: async () => {
      const [team, profiles, news, events] = await Promise.all([
        supabase.from("team_members").select("id, name").order("name").limit(500),
        supabase.from("profiles").select("id, display_name").order("display_name").limit(500),
        supabase.from("news_posts").select("id, title").order("created_at", { ascending: false }).limit(200),
        supabase.from("events").select("id, title").order("created_at", { ascending: false }).limit(200),
      ]);
      const names = new Set((team.data ?? []).map((t) => t.name?.toLowerCase()));
      const people = [
        ...(team.data ?? []).map((t) => ({ key: "t" + t.id, name: t.name, to: "/admin/personen?tab=team" })),
        ...(profiles.data ?? []).filter((p: any) => p.display_name && !names.has(p.display_name.toLowerCase()))
          .map((p: any) => ({ key: "p" + p.id, name: p.display_name, to: "/admin/personen?tab=konten" })),
      ];
      return { people, news: news.data ?? [], events: events.data ?? [] };
    },
  });

  const go = (to: string) => { onOpenChange(false); navigate(to); };
  const areas = [...ADMIN_NAV.flatMap((g) => g.items), ADMIN_SETTINGS_ITEM];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Suchen: Personen, Seiten, News …" />
      <CommandList>
        <CommandEmpty>Nichts gefunden.</CommandEmpty>
        <CommandGroup heading="Schnellaktionen">
          {ACTIONS.map((a) => <CommandItem key={a.to} value={"aktion " + a.label} onSelect={() => go(a.to)}><Plus className="mr-2 h-4 w-4" />{a.label}</CommandItem>)}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Bereiche">
          {areas.map((a) => <CommandItem key={a.to} value={"bereich " + a.label} onSelect={() => go(a.to)}><ArrowRight className="mr-2 h-4 w-4" />{a.label}</CommandItem>)}
        </CommandGroup>
        <CommandGroup heading="Seiten">
          {PAGES.map((p) => <CommandItem key={p.to} value={"seite " + p.label} onSelect={() => go(p.to)}><FileText className="mr-2 h-4 w-4" />{p.label}</CommandItem>)}
        </CommandGroup>
        {!!data?.people.length && (
          <CommandGroup heading="Personen">
            {data.people.map((p) => <CommandItem key={p.key} value={"person " + p.name + " " + p.key} onSelect={() => go(p.to)}><User className="mr-2 h-4 w-4" />{p.name}</CommandItem>)}
          </CommandGroup>
        )}
        {!!data?.news.length && (
          <CommandGroup heading="News">
            {data.news.map((n) => <CommandItem key={n.id} value={"news " + n.title + " " + n.id} onSelect={() => go(`/admin/news/${n.id}`)}><Newspaper className="mr-2 h-4 w-4" />{n.title}</CommandItem>)}
          </CommandGroup>
        )}
        {!!data?.events.length && (
          <CommandGroup heading="Events">
            {data.events.map((e) => <CommandItem key={e.id} value={"event " + e.title + " " + e.id} onSelect={() => go(`/admin/events?id=${e.id}`)}><Calendar className="mr-2 h-4 w-4" />{e.title}</CommandItem>)}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
};
export default CommandPalette;
