import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/admin/ui/PageHeader";
import EditDrawer from "@/components/admin/ui/EditDrawer";
import StatusChip from "@/components/admin/ui/StatusChip";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { UnsavedChangesDialog } from "@/components/admin/ui/UnsavedChangesGuard";
import { SortableList } from "@/components/admin/ui/SortableList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, ExternalLink, MapPin, Plus, Trash2, Users, X } from "lucide-react";
import HeroField from "./HeroField";

type Agency = { id: string; name: string; slug: string; address: string | null; phone: string | null; email: string | null; opening_hours: string | null;
  image_url: string | null; map_lat: number | null; map_lng: number | null; active: boolean; sort_order: number; leader_name: string | null; leader_role: string | null;
  description_de: string | null; description_fr: string | null; description_it: string | null; description_en: string | null };
const empty = { name: "", slug: "", address: "", phone: "", email: "", opening_hours: "", image_url: "", map_lat: "", map_lng: "", active: true, leader_name: "", leader_role: "",
  description_de: "", description_fr: "", description_it: "", description_en: "", seo_title: "", seo_description: "" };
type Form = typeof empty;
const LANGS = [["de", "Deutsch"], ["fr", "Französisch"], ["it", "Italienisch"], ["en", "Englisch"]] as const;
const cityOf = (addr: string | null) => (addr?.match(/\b\d{4}\s+([^,\n]+)/)?.[1] ?? "").trim();
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const AdminAgenturenPage = () => {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Agency | "new" | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [initial, setInitial] = useState<Form>(empty);
  const [ask, setAsk] = useState(false);
  const [trash, setTrash] = useState(false);
  const { data: agencies = [], isLoading } = useQuery({
    queryKey: ["admin-agencies"],
    queryFn: async () => { const { data, error } = await supabase.from("agencies").select("*").order("sort_order"); if (error) throw error; return data as Agency[]; },
  });
  const { data: members = [] } = useQuery({
    queryKey: ["admin-agency-team"],
    queryFn: async () => (await supabase.from("team_members").select("id, name, role_de, image_url, agency_id, sort_order, active").order("sort_order")).data ?? [],
  });
  const { data: heroRows = [] } = useQuery({ queryKey: ["admin-heroes"], queryFn: async () => (await supabase.from("page_heroes").select("*")).data ?? [] });
  const [hero, setHero] = useState<string | null>(null);
  const heroUrl = (slug: string) => (heroRows as any[]).find((h) => h.page_key === `agency-${slug}`)?.image_url ?? "";

  const open = async (a: Agency | "new") => {
    let seo: any = null;
    if (a !== "new") seo = (await supabase.from("seo_settings").select("title, description").eq("route", `/agenturen/${a.slug}`).maybeSingle()).data;
    const f: Form = a === "new" ? empty : { name: a.name, slug: a.slug, address: a.address || "", phone: a.phone || "", email: a.email || "", opening_hours: a.opening_hours || "",
      image_url: a.image_url || "", map_lat: a.map_lat?.toString() ?? "", map_lng: a.map_lng?.toString() ?? "", active: a.active, leader_name: a.leader_name || "", leader_role: a.leader_role || "",
      description_de: a.description_de || "", description_fr: a.description_fr || "", description_it: a.description_it || "", description_en: a.description_en || "",
      seo_title: seo?.title || "", seo_description: seo?.description || "" };
    setForm(f); setInitial(f); setHero(null); setEdit(a);
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || hero !== null;
  const close = () => { setEdit(null); setAsk(false); };
  const set = (k: keyof Form) => (v: any) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      const { seo_title, seo_description, ...rest } = form;
      const slug = rest.slug.trim() || slugify(rest.name);
      const row = { ...rest, slug, map_lat: rest.map_lat ? parseFloat(rest.map_lat) : null, map_lng: rest.map_lng ? parseFloat(rest.map_lng) : null, image_url: rest.image_url || null };
      if (edit === "new") {
        const { error } = await supabase.from("agencies").insert({ ...row, sort_order: agencies.length }); if (error) throw error;
      } else {
        const old = (edit as Agency).slug;
        const { error } = await supabase.from("agencies").update(row).eq("id", (edit as Agency).id); if (error) throw error;
        // Hero images are stored under the slug: carry them along when the slug changes.
        if (old !== slug) {
          await supabase.from("page_heroes").update({ page_key: `agency-${slug}` }).eq("page_key", `agency-${old}`);
          await supabase.from("seo_settings").update({ route: `/agenturen/${slug}` }).eq("route", `/agenturen/${old}`);
        }
      }
      if (hero !== null) { const { error } = await supabase.from("page_heroes").upsert({ page_key: `agency-${slug}`, image_url: hero }, { onConflict: "page_key" }); if (error) throw error; }
      if (seo_title !== initial.seo_title || seo_description !== initial.seo_description) {
        const { error } = await supabase.from("seo_settings").upsert({ route: `/agenturen/${slug}`, label: `Agentur ${row.name}`, title: seo_title || null, description: seo_description || null }, { onConflict: "route" });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      ["admin-agencies", "agencies", "agency", "admin-heroes", "page-hero", "seo_settings", "seo_settings_all", "home-agencies"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      toast.success("Agentur gespeichert"); close();
    },
    onError: (e: any) => toast.error("Speichern fehlgeschlagen: " + e.message),
  });

  const current = edit && edit !== "new" ? edit : null;
  return (
    <div>
      <PageHeader title="Agenturen" subtitle="Standorte, Kontaktangaben und Teams der Generalagenturen"
        actions={<Button className="h-10" onClick={() => open("new")}><Plus className="mr-1 h-4 w-4" />Neue Agentur</Button>} />
      {isLoading ? <p className="text-sm text-muted-foreground">Lädt …</p> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {agencies.map((a) => {
            const count = members.filter((m: any) => m.agency_id === a.id).length;
            return (
              <button key={a.id} onClick={() => open(a)} className="overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-[#DADBCF] hover:bg-[hsl(var(--admin-hover))]">
                <div className="aspect-[16/9] bg-[hsl(var(--admin-hover))]">
                  {a.image_url ? <img src={a.image_url} alt={a.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><Building2 className="h-6 w-6" /></div>}
                </div>
                <div className="space-y-1.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{a.name}</p>
                    <StatusChip status={a.active ? "published" : "archived"} label={a.active ? "Aktiv" : "Inaktiv"} />
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{cityOf(a.address) || a.address || "Kein Ort"}</p>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-3.5 w-3.5" />{count} {count === 1 ? "Person" : "Personen"}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <EditDrawer open={!!edit} onOpenChange={(o) => { if (!o) dirty ? setAsk(true) : close(); }} title={edit === "new" ? "Neue Agentur" : form.name || "Agentur"}
        onSave={() => { if (!form.name.trim()) return toast.error("Bitte einen Namen eingeben"); save.mutate(); }} saving={save.isPending}
        tabs={[
          { value: "angaben", label: "Angaben", content: (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <F id="ag-name" label="Name" v={form.name} on={set("name")} />
                <F id="ag-slug" label="Adresse auf der Website (Slug)" v={form.slug} on={set("slug")} ph={slugify(form.name) || "z. B. rothenburg"} />
              </div>
              <div className="space-y-1.5"><Label htmlFor="ag-addr">Adresse</Label><Textarea id="ag-addr" rows={2} value={form.address} onChange={(e) => set("address")(e.target.value)} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <F id="ag-phone" label="Telefon" v={form.phone} on={set("phone")} />
                <F id="ag-mail" label="E-Mail" v={form.email} on={set("email")} />
              </div>
              <div className="space-y-1.5"><Label htmlFor="ag-hours">Öffnungszeiten</Label><Textarea id="ag-hours" rows={3} value={form.opening_hours} onChange={(e) => set("opening_hours")(e.target.value)} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <F id="ag-ln" label="Agenturleitung – Name" v={form.leader_name} on={set("leader_name")} />
                <F id="ag-lr" label="Agenturleitung – Funktion" v={form.leader_role} on={set("leader_role")} />
                <F id="ag-lat" label="Karte: Breitengrad" v={form.map_lat} on={set("map_lat")} ph="47.0502" />
                <F id="ag-lng" label="Karte: Längengrad" v={form.map_lng} on={set("map_lng")} ph="8.3093" />
              </div>
              <HeroField slotKey={`agency-card-${form.slug || "neu"}`} folder="agencies" aspect={16 / 9} label="Bild der Agentur" imageUrl={form.image_url} onImage={set("image_url")} />
              <label className="flex items-center gap-3 text-sm"><Switch checked={form.active} onCheckedChange={set("active")} />Auf der Website zeigen</label>
              {current && <Button variant="outline" className="h-10" onClick={() => setTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>}
            </div>
          ) },
          { value: "team", label: "Team", content: current ? <TeamTab agency={current} members={members as any[]} /> : <p className="text-sm text-muted-foreground">Speichere die Agentur zuerst, dann kannst du Personen zuordnen.</p> },
          { value: "website", label: "Website", content: (
            <div className="space-y-4">
              {current && <Button variant="outline" className="h-10" asChild><a href={`/agenturen/${current.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Auf Website ansehen</a></Button>}
              <Tabs defaultValue="de">
                <TabsList className="mb-3">{LANGS.map(([l]) => <TabsTrigger key={l} value={l}>{l.toUpperCase()}</TabsTrigger>)}</TabsList>
                {LANGS.map(([l, n]) => (
                  <TabsContent key={l} value={l} className="space-y-1.5">
                    <Label htmlFor={`ag-d-${l}`}>Beschreibung {n}</Label>
                    <Textarea id={`ag-d-${l}`} rows={6} value={(form as any)[`description_${l}`]} onChange={(e) => set(`description_${l}` as keyof Form)(e.target.value)} />
                  </TabsContent>
                ))}
              </Tabs>
              <HeroField slotKey={`agency-${form.slug || "neu"}`} label="Titelbild der Agenturseite" imageUrl={hero ?? heroUrl(form.slug)} onImage={setHero} />
              <F id="ag-seo-t" label="SEO: Meta-Titel" v={form.seo_title} on={set("seo_title")} ph={`${form.name} | SSM Partner`} />
              <div className="space-y-1.5">
                <div className="flex justify-between"><Label htmlFor="ag-seo-d">SEO: Meta-Beschreibung</Label><span className="text-xs text-muted-foreground">{form.seo_description.length}/160</span></div>
                <Textarea id="ag-seo-d" rows={3} value={form.seo_description} onChange={(e) => set("seo_description")(e.target.value)} />
              </div>
            </div>
          ) },
        ]} />
      <UnsavedChangesDialog open={ask} onContinue={() => setAsk(false)} onDiscard={close} onSave={() => { setAsk(false); save.mutate(); }} />
      {current && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="agencies" recordId={current.id} label={current.name} onDone={close} />}
    </div>
  );
};

const F = ({ id, label, v, on, ph }: { id: string; label: string; v: string; on: (v: string) => void; ph?: string }) => (
  <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label><Input id={id} className="h-10" value={v} onChange={(e) => on(e.target.value)} placeholder={ph} /></div>
);

/** People of this agency (from Personen): assignment and order only; changes save immediately. */
function TeamTab({ agency, members }: { agency: Agency; members: any[] }) {
  const qc = useQueryClient();
  const assigned = members.filter((m) => m.agency_id === agency.id);
  const [items, setItems] = useState(assigned);
  useEffect(() => setItems(members.filter((m) => m.agency_id === agency.id)), [members, agency.id]);
  const refresh = () => ["admin-agency-team", "admin-agencies-member-counts", "agency-team-members", "admin-team"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  const assign = async (id: string, agency_id: string | null) => {
    const { error } = await supabase.from("team_members").update({ agency_id }).eq("id", id);
    if (error) return toast.error(error.message);
    refresh(); toast.success(agency_id ? "Person zugeordnet" : "Zuordnung entfernt");
  };
  const reorder = async (next: any[]) => {
    setItems(next);
    // Reuse this agency's existing sort values so the order on other team pages stays untouched.
    const slots = items.map((m) => m.sort_order).sort((a, b) => a - b).map((v, i, arr) => (i > 0 && v <= arr[i - 1] ? arr[i - 1] + 1 : v));
    try {
      const res = await Promise.all(next.map((m, i) => supabase.from("team_members").update({ sort_order: slots[i] }).eq("id", m.id)));
      const err = res.find((r) => r.error)?.error; if (err) throw err;
      refresh(); toast.success("Reihenfolge gespeichert"); } catch (e: any) { toast.error(e.message); refresh(); }
  };
  const others = members.filter((m) => m.agency_id !== agency.id);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Ziehen zum Sortieren. Wird sofort gespeichert.</p>
        <Button variant="link" className="h-10 px-0" asChild><Link to="/admin/personen?tab=team">In Personen bearbeiten</Link></Button>
      </div>
      <Select value="" onValueChange={(id) => assign(id, agency.id)}>
        <SelectTrigger className="h-10" aria-label="Person hinzufügen"><SelectValue placeholder="Person zu dieser Agentur hinzufügen …" /></SelectTrigger>
        <SelectContent>{others.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}{m.agency_id ? " (andere Agentur)" : ""}</SelectItem>)}</SelectContent>
      </Select>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">Noch keine Personen zugeordnet.</p> : (
        <SortableList items={items} onReorder={reorder} className="space-y-2" renderItem={(m, handle) => (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2">
            {handle}
            {m.image_url ? <img src={m.image_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="h-9 w-9 rounded-full bg-[hsl(var(--admin-hover))]" />}
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name}</p><p className="truncate text-xs text-muted-foreground">{m.role_de || "–"}</p></div>
            <Button size="icon" variant="ghost" className="h-9 w-9" title="Aus Agentur entfernen" onClick={() => assign(m.id, null)}><X className="h-4 w-4" /></Button>
          </div>
        )} />
      )}
      <p className="text-xs text-muted-foreground">Hinweis: Die öffentliche Agenturseite zeigt zusätzlich ältere Einträge, die direkt bei der Agentur hinterlegt wurden.</p>
    </div>
  );
}
export default AdminAgenturenPage;
