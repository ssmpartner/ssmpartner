import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/admin/ui/PageHeader";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import UnsavedChangesGuard, { UnsavedChangesDialog } from "@/components/admin/ui/UnsavedChangesGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExternalLink, FileText, Menu, Plus, Search, Trash2 } from "lucide-react";
import { WEBSITE_PAGES, groupPagesByMenu, SEO_LIMITS, snippet, type WebsitePage } from "@/lib/websitePages";
import HeroField from "./HeroField";
import SliderList from "./SliderList";
import MenuEditor from "./MenuEditor";
import AdminVag45 from "../AdminVag45";

const SITE = "https://ssmpartner.ch";
type Row = { id: string; page: string; section_key: string; lang: string; title: string | null; body: string | null; link_text: string | null; link_url: string | null; sort_order: number };
type TextFields = Pick<Row, "title" | "body" | "link_text" | "link_url">;
type SeoDraft = { title?: string; description?: string; og_image?: string; noindex?: boolean };
const FIELDS: { k: keyof TextFields; label: string; long?: boolean }[] = [
  { k: "title", label: "Titel" }, { k: "body", label: "Text", long: true }, { k: "link_text", label: "Link-Text" }, { k: "link_url", label: "Link-Ziel" },
];
const SECOND = [["fr", "Französisch"], ["it", "Italienisch"], ["en", "Englisch"]] as const;

const AdminSeitenPage = () => {
  const [params, setParams] = useSearchParams();
  const seite = params.get("seite") ?? "home";
  const [search, setSearch] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const { data: menu = [] } = useQuery({
    queryKey: ["admin-nav"],
    queryFn: async () => (await supabase.from("nav_items").select("*").order("sort_order")).data ?? [],
  });
  const groups = useMemo(() => groupPagesByMenu(menu.map((m: any) => m.url)), [menu]);
  const go = (key: string) => {
    if (key === seite) return;
    if (dirty) return setPending(key);
    setParams((p) => { const n = new URLSearchParams(p); n.set("seite", key); n.delete("tab"); return n; }, { replace: true });
  };
  const page = WEBSITE_PAGES.find((p) => p.key === seite);
  const match = (p: WebsitePage) => !search || p.label.toLowerCase().includes(search.toLowerCase()) || p.route.includes(search.toLowerCase());
  const item = (active: boolean) => `flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[hsl(var(--admin-hover))] ${active ? "bg-[hsl(var(--admin-hover))] font-semibold" : ""}`;

  return (
    <div>
      <PageHeader title="Seiten & Texte" subtitle="Texte, Bilder, Menü und Suchmaschinen-Angaben der Website" />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-xl border border-border bg-card p-3">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Seite suchen …" className="h-10 pl-9" aria-label="Seite suchen" />
          </div>
          <button className={item(seite === "menue")} onClick={() => go("menue")}><Menu className="h-4 w-4" />Menü & Navigation</button>
          {groups.map((g) => {
            const pages = g.pages.filter(match);
            if (!pages.length) return null;
            return (
              <div key={g.title} className="mt-3">
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{g.title}</p>
                {pages.map((p) => <button key={p.key} className={item(seite === p.key)} onClick={() => go(p.key)}><FileText className="h-4 w-4" />{p.label}</button>)}
              </div>
            );
          })}
        </aside>
        <section className="min-w-0 rounded-xl border border-border bg-card p-6">
          {seite === "menue" ? <MenuEditor /> : page ? <PageEditor key={page.key} page={page} onDirty={setDirty} /> : <p className="text-sm text-muted-foreground">Seite nicht gefunden.</p>}
        </section>
      </div>
      <UnsavedChangesDialog open={!!pending} onContinue={() => setPending(null)}
        onDiscard={() => { const k = pending!; setPending(null); setDirty(false); setParams((p) => { const n = new URLSearchParams(p); n.set("seite", k); n.delete("tab"); return n; }, { replace: true }); }} />
    </div>
  );
};

function PageEditor({ page, onDirty }: { page: WebsitePage; onDirty: (d: boolean) => void }) {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tabs = ["texte", "bilder", "seo", ...(page.key === "vag45" ? ["downloads", "partner"] : [])];
  const tab = tabs.includes(params.get("tab") ?? "") ? params.get("tab")! : "texte";
  const [lang2, setLang2] = useState<"fr" | "it" | "en">("fr");
  const [texts, setTexts] = useState<Record<string, Partial<TextFields>>>({});
  const [heroes, setHeroes] = useState<Record<string, { image_url?: string; alt_text?: string }>>({});
  const [seo, setSeo] = useState<SeoDraft>({});
  const [saving, setSaving] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [trash, setTrash] = useState<{ section: string; ids: string[] } | null>(null);

  const { data: rows = [] } = useQuery({
    queryKey: ["admin-content-page", page.key],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_content").select("*").eq("page", page.key).order("sort_order");
      if (error) throw error;
      return data as Row[];
    },
  });
  const { data: heroRows = [] } = useQuery({
    queryKey: ["admin-heroes"],
    queryFn: async () => (await supabase.from("page_heroes").select("*")).data ?? [],
  });
  const { data: seoRow } = useQuery({
    queryKey: ["seo_settings", page.route],
    queryFn: async () => (await supabase.from("seo_settings").select("*").eq("route", page.route).maybeSingle()).data,
  });

  const dirty = Object.keys(texts).length + Object.keys(heroes).length + Object.keys(seo).length > 0;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  useEffect(() => () => onDirty(false), [onDirty]);

  const sections = useMemo(() => {
    const order: string[] = [];
    rows.forEach((r) => { if (!order.includes(r.section_key)) order.push(r.section_key); });
    return order;
  }, [rows]);
  const row = (s: string, l: string) => rows.find((r) => r.section_key === s && r.lang === l);
  const val = (s: string, l: string, f: keyof TextFields) => texts[`${s}|${l}`]?.[f] ?? row(s, l)?.[f] ?? "";
  const setVal = (s: string, l: string, f: keyof TextFields, v: string) => setTexts((t) => ({ ...t, [`${s}|${l}`]: { ...t[`${s}|${l}`], [f]: v } }));
  const hero = (k: string) => { const h: any = heroRows.find((r: any) => r.page_key === k); return { image_url: heroes[k]?.image_url ?? h?.image_url ?? "", alt_text: heroes[k]?.alt_text ?? h?.alt_text ?? "" }; };
  const seoVal = { title: seo.title ?? seoRow?.title ?? "", description: seo.description ?? seoRow?.description ?? "", og_image: seo.og_image ?? seoRow?.og_image ?? "", noindex: seo.noindex ?? seoRow?.noindex ?? false };

  const discard = () => { setTexts({}); setHeroes({}); setSeo({}); };
  const save = async () => {
    setSaving(true);
    try {
      const textRows = Object.entries(texts).map(([k, p]) => {
        const [section_key, lang] = k.split("|");
        const base = row(section_key, lang) ?? row(section_key, "de");
        const cur = row(section_key, lang);
        return { page: page.key, section_key, lang, sort_order: base?.sort_order ?? 0,
          title: cur?.title ?? null, body: cur?.body ?? null, link_text: cur?.link_text ?? null, link_url: cur?.link_url ?? null, ...p };
      });
      if (textRows.length) { const { error } = await supabase.from("site_content").upsert(textRows, { onConflict: "page,section_key,lang" }); if (error) throw error; }
      const heroUps = Object.entries(heroes).map(([page_key, p]) => ({ page_key, ...hero(page_key), ...p }));
      if (heroUps.length) { const { error } = await supabase.from("page_heroes").upsert(heroUps, { onConflict: "page_key" }); if (error) throw error; }
      if (Object.keys(seo).length) {
        const { error } = await supabase.from("seo_settings").upsert({ route: page.route, label: seoRow?.label || page.label, ...seoVal,
          title: seoVal.title || null, description: seoVal.description || null, og_image: seoVal.og_image || null }, { onConflict: "route" });
        if (error) throw error;
      }
      discard();
      ["admin-content-page", "admin-content", "site-content", "home-content", "admin-heroes", "page-hero", "home-heroes", "seo_settings", "seo_settings_all"]
        .forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      toast.success("Gespeichert");
    } catch (e: any) { toast.error("Speichern fehlgeschlagen: " + e.message); } finally { setSaving(false); }
  };

  const addSection = async () => {
    const key = (newKey ?? "").trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
    if (!key) return;
    if (sections.includes(key)) return toast.error("Diesen Schlüssel gibt es schon");
    const { error } = await supabase.from("site_content").insert({ page: page.key, section_key: key, lang: "de", sort_order: rows.length });
    if (error) return toast.error(error.message);
    setNewKey(null); qc.invalidateQueries({ queryKey: ["admin-content-page", page.key] }); toast.success("Textblock angelegt");
  };

  const setTab = (v: string) => setParams((p) => { const n = new URLSearchParams(p); n.set("tab", v); return n; }, { replace: true });
  const descLen = seoVal.description.length, titleLen = seoVal.title.length;

  return (
    <div className="pb-20">
      <UnsavedChangesGuard when={dirty} />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{page.label}</h2>
          <p className="text-sm text-muted-foreground">{SITE.replace("https://", "")}{page.route === "/" ? "" : page.route}</p>
        </div>
        <Button variant="outline" className="h-10" asChild>
          <a href={page.route} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Auf Website ansehen</a>
        </Button>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5 h-auto flex-wrap bg-[hsl(var(--admin-hover))] p-1">
          <TabsTrigger value="texte" className="min-h-[36px] px-4">Texte</TabsTrigger>
          <TabsTrigger value="bilder" className="min-h-[36px] px-4">Titelbild{page.key === "home" ? " & Slider" : ""}</TabsTrigger>
          <TabsTrigger value="seo" className="min-h-[36px] px-4">SEO</TabsTrigger>
          {page.key === "vag45" && <><TabsTrigger value="downloads" className="min-h-[36px] px-4">Downloads</TabsTrigger><TabsTrigger value="partner" className="min-h-[36px] px-4">Partner</TabsTrigger></>}
        </TabsList>

        <TabsContent value="texte" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Zweite Spalte:</span>
              <Select value={lang2} onValueChange={(v) => setLang2(v as any)}>
                <SelectTrigger className="h-10 w-[160px]" aria-label="Zweite Sprache"><SelectValue /></SelectTrigger>
                <SelectContent>{SECOND.map(([l, n]) => <SelectItem key={l} value={l}>{n}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {newKey === null ? <Button variant="outline" className="h-10" onClick={() => setNewKey("")}><Plus className="mr-1 h-4 w-4" />Neuer Textblock</Button> : (
              <div className="flex gap-2">
                <Input autoFocus className="h-10 w-[220px]" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="Schlüssel, z. B. intro" aria-label="Schlüssel des Textblocks" onKeyDown={(e) => e.key === "Enter" && addSection()} />
                <Button className="h-10" onClick={addSection}>Anlegen</Button>
                <Button variant="ghost" className="h-10" onClick={() => setNewKey(null)}>Abbrechen</Button>
              </div>
            )}
          </div>
          {sections.length === 0 && <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Für diese Seite sind noch keine Textblöcke hinterlegt.</p>}
          {sections.map((s) => {
            const missing = !row(s, lang2) || FIELDS.some((f) => (val(s, "de", f.k) && !val(s, lang2, f.k)));
            return (
              <div key={s} className="rounded-xl border border-border">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <span className="text-sm font-semibold">{s}</span>
                  <div className="flex items-center gap-2">
                    {missing && <span className="rounded-full bg-[#EEEFE7] px-2 py-0.5 text-[11px] font-semibold text-[#6A7C76]">{lang2.toUpperCase()}-Übersetzung fehlt</span>}
                    <Button size="icon" variant="ghost" className="h-8 w-8" title="Textblock in den Papierkorb" onClick={() => setTrash({ section: s, ids: rows.filter((r) => r.section_key === s).map((r) => r.id) })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                <div className="grid gap-4 p-4 md:grid-cols-2">
                  {(["de", lang2] as const).map((l) => (
                    <div key={l} className="space-y-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{l === "de" ? "Deutsch" : SECOND.find((x) => x[0] === l)![1]}</p>
                      {FIELDS.filter((f) => f.k === "title" || f.k === "body" || val(s, "de", f.k) || val(s, l, f.k)).map((f) => {
                        const id = `${s}-${l}-${f.k}`;
                        return (
                          <div key={f.k} className="space-y-1.5">
                            <Label htmlFor={id}>{f.label}</Label>
                            {f.long ? <Textarea id={id} rows={4} value={val(s, l, f.k) as string} onChange={(e) => setVal(s, l, f.k, e.target.value)} />
                              : <Input id={id} className="h-10" value={val(s, l, f.k) as string} onChange={(e) => setVal(s, l, f.k, e.target.value)} />}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="bilder" className="space-y-4">
          {page.heroes.map((h) => (
            <HeroField key={h.key} slotKey={h.key} label={h.label} imageUrl={hero(h.key).image_url} altText={hero(h.key).alt_text}
              onImage={(u) => setHeroes((x) => ({ ...x, [h.key]: { ...x[h.key], image_url: u } }))}
              onAlt={(a) => setHeroes((x) => ({ ...x, [h.key]: { ...x[h.key], alt_text: a } }))} />
          ))}
          <p className="text-xs text-muted-foreground">Empfohlen: 1920 × 800 px, JPG oder WebP, max. 500 KB.</p>
          {page.key === "home" && <div className="pt-4"><SliderList /></div>}
        </TabsContent>

        <TabsContent value="seo" className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex justify-between"><Label htmlFor="seo-title">Meta-Titel</Label><span className={`text-xs ${titleLen > SEO_LIMITS.title ? "text-[#B23A2D]" : "text-muted-foreground"}`}>{titleLen}/{SEO_LIMITS.title}</span></div>
            <Input id="seo-title" className="h-10" value={seoVal.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} placeholder={`${page.label} | SSM Partner`} />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between"><Label htmlFor="seo-desc">Meta-Beschreibung</Label><span className={`text-xs ${descLen > SEO_LIMITS.description ? "text-[#B23A2D]" : "text-muted-foreground"}`}>{descLen}/{SEO_LIMITS.description}</span></div>
            <Textarea id="seo-desc" rows={3} value={seoVal.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="seo-og">Vorschaubild für Social Media (Link)</Label>
            <Input id="seo-og" className="h-10" value={seoVal.og_image} onChange={(e) => setSeo({ ...seo, og_image: e.target.value })} placeholder="https://…" />
          </div>
          <label className="flex items-center gap-3 text-sm"><Switch checked={seoVal.noindex} onCheckedChange={(v) => setSeo({ ...seo, noindex: v })} />Von Google ausschliessen (noindex)</label>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">So erscheint die Seite bei Google</p>
            <div className="rounded-xl border border-border bg-white p-4">
              <p className="text-xs text-[#4F7A5F]">{SITE.replace("https://", "")}{page.route === "/" ? "" : ` › ${page.route.slice(1)}`}</p>
              <p className="mt-0.5 text-lg leading-snug text-[#324642]">{snippet(seoVal.title || `${page.label} | SSM Partner`, SEO_LIMITS.title)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{snippet(seoVal.description || "Keine Beschreibung hinterlegt – Google wählt dann selbst einen Text aus der Seite.", SEO_LIMITS.description)}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Die Social-Media-Links der Website findest du unter Einstellungen.</p>
        </TabsContent>

        {page.key === "vag45" && <>
          <TabsContent value="downloads"><AdminVag45 section="downloads" /></TabsContent>
          <TabsContent value="partner"><AdminVag45 section="partners" /></TabsContent>
        </>}
      </Tabs>

      {(tab === "texte" || tab === "bilder" || tab === "seo" || dirty) && (
        <div className="sticky bottom-0 -mx-6 -mb-6 mt-6 flex items-center justify-end gap-2 rounded-b-xl border-t border-border bg-card px-6 py-3">
          <span className="mr-auto text-sm text-muted-foreground">{dirty ? "Ungespeicherte Änderungen" : "Alles gespeichert"}</span>
          <Button variant="outline" className="h-10" disabled={!dirty || saving} onClick={discard}>Verwerfen</Button>
          <Button className="h-10" disabled={!dirty || saving} onClick={save}>{saving ? "Speichert …" : "Speichern"}</Button>
        </div>
      )}
      {trash && <MoveToTrashDialog open onOpenChange={(o) => !o && setTrash(null)} table="site_content" recordIds={trash.ids} label={`Textblock ${trash.section}`} />}
    </div>
  );
}
export default AdminSeitenPage;
