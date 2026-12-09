import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, ExternalLink, Image as ImageIcon, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import MediaPickerModal from "@/components/MediaPickerModal";
import RichTextEditor from "@/components/RichTextEditor";
import PageHeader from "@/components/admin/ui/PageHeader";
import ListDetailLayout from "@/components/admin/ui/ListDetailLayout";
import StatusChip from "@/components/admin/ui/StatusChip";
import EmptyState from "@/components/admin/ui/EmptyState";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import UnsavedChangesGuard, { UnsavedChangesDialog } from "@/components/admin/ui/UnsavedChangesGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const DEFAULT_CONFIRM = "Mit Ihrer Anmeldung bestätigen Sie Ihre Teilnahme am Event. Bitte erscheinen Sie pünktlich.";

type Q = { id: string; type: "text" | "single" | "multi"; question: string; required: boolean; options: string[] };
type Form = {
  title: string; slug: string; description: string; cover_image_url: string; category_id: string; location: string; location_url: string;
  start_at: string; end_at: string; registration_enabled: boolean; registration_deadline: string; capacity: string; contact_person_id: string;
  confirmation_text: string; confirmation_questions: Q[]; published: boolean;
};
const EMPTY: Form = { title: "", slug: "", description: "", cover_image_url: "", category_id: "", location: "", location_url: "", start_at: "", end_at: "",
  registration_enabled: true, registration_deadline: "", capacity: "", contact_person_id: "", confirmation_text: DEFAULT_CONFIRM, confirmation_questions: [], published: false };
const fromRow = (e: any): Form => ({
  title: e.title, slug: e.slug, description: e.description ?? "", cover_image_url: e.cover_image_url ?? "", category_id: e.category_id ?? "",
  location: e.location ?? "", location_url: e.location_url ?? "", start_at: toLocal(e.start_at), end_at: toLocal(e.end_at),
  registration_enabled: e.registration_enabled, registration_deadline: toLocal(e.registration_deadline), capacity: e.capacity ? String(e.capacity) : "",
  contact_person_id: e.contact_person_id ?? "", confirmation_text: e.confirmation_text ?? "", confirmation_questions: Array.isArray(e.confirmation_questions) ? e.confirmation_questions : [],
  published: e.published,
});

const DateBlock = ({ iso }: { iso: string }) => {
  const d = new Date(iso);
  return (
    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[hsl(var(--admin-hover))] leading-none">
      <span className="text-lg font-bold">{d.getDate()}</span>
      <span className="text-[10px] uppercase text-muted-foreground">{d.toLocaleDateString("de-CH", { month: "short" })}</span>
    </div>
  );
};
const eventChip = (e: { published: boolean; start_at: string }) =>
  !e.published ? <StatusChip status="draft" /> : new Date(e.start_at) < new Date() ? <StatusChip status="archived" label="Vorbei" /> : <StatusChip status="published" />;

const AdminEventsPage = () => {
  const [params, setParams] = useSearchParams();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [when, setWhen] = useState<"kommend" | "vorbei" | "alle">("kommend");
  const selId = params.get("id");
  const isNew = params.get("neu") === "1";
  const [form, setForm] = useState<Form>(EMPTY);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<null | (() => void)>(null);
  const [tab, setTab] = useState("details");
  const [picker, setPicker] = useState(false);
  const [trash, setTrash] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setDirty(true); };

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => (await supabase.from("events").select("*").order("start_at", { ascending: false })).data ?? [],
  });
  const { data: regCounts = {} } = useQuery({
    queryKey: ["event-reg-counts"],
    queryFn: async () => {
      const m: Record<string, number> = {};
      ((await supabase.from("event_registrations").select("event_id")).data ?? []).forEach((r) => { m[r.event_id] = (m[r.event_id] || 0) + 1; });
      return m;
    },
  });
  const { data: categories = [] } = useQuery({ queryKey: ["news-categories"], queryFn: async () => (await supabase.from("news_categories").select("*").order("sort_order")).data ?? [] });
  const { data: team = [] } = useQuery({ queryKey: ["team-members-min"], queryFn: async () => (await supabase.from("team_members").select("id, name, image_url, role_de").eq("active", true).order("name")).data ?? [] });
  const current = events.find((e) => e.id === selId);

  // Load the form once per selected event, never on background refresh.
  useEffect(() => {
    if (isNew) { setForm(params.get("vorlage") && current ? { ...fromRow(current), title: `${current.title} (Kopie)`, slug: "", published: false } : EMPTY); setDirty(!!params.get("vorlage")); setTab("details"); return; }
    if (current) { setForm(fromRow(current)); setDirty(false); setTab("details"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selId, isNew, !!current]);

  const guard = (fn: () => void) => (dirty ? setPending(() => fn) : fn());
  const open = (next: Record<string, string>) => guard(() => { setDirty(false); setParams(next, { replace: true }); });

  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) throw new Error("Bitte einen Titel eingeben");
      if (!form.start_at) throw new Error("Bitte Datum und Uhrzeit für den Beginn angeben");
      const payload: any = {
        title: form.title.trim(), slug: form.slug || slugify(`${form.title}-${Date.now().toString(36)}`), description: form.description,
        cover_image_url: form.cover_image_url || null, category_id: form.category_id || null, location: form.location || null, location_url: form.location_url || null,
        start_at: new Date(form.start_at).toISOString(), end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
        registration_enabled: form.registration_enabled, registration_deadline: form.registration_deadline ? new Date(form.registration_deadline).toISOString() : null,
        capacity: form.capacity ? Number(form.capacity) : null, contact_person_id: form.contact_person_id || null,
        confirmation_text: form.confirmation_text || null, confirmation_questions: form.confirmation_questions, published: form.published,
      };
      if (current && !isNew) {
        const { error } = await supabase.from("events").update(payload).eq("id", current.id);
        if (error) throw error;
        return current.id;
      }
      const { data, error } = await supabase.from("events").insert({ ...payload, author_id: user?.id }).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      setDirty(false); toast.success("Event gespeichert");
      qc.invalidateQueries({ queryKey: ["admin-events"] }); qc.invalidateQueries({ queryKey: ["admin_command_palette"] });
      setParams({ id }, { replace: true });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const list = useMemo(() => {
    const now = new Date();
    return events
      .filter((e) => when === "alle" || (when === "kommend" ? new Date(e.start_at) >= now : new Date(e.start_at) < now))
      .filter((e) => !q || `${e.title} ${e.location ?? ""}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (when === "kommend" ? 1 : -1) * (new Date(a.start_at).getTime() - new Date(b.start_at).getTime()));
  }, [events, when, q]);

  const showDetail = isNew || !!current;
  return (
    <div>
      <UnsavedChangesGuard when={dirty} />
      <PageHeader title="Events" subtitle="Anlässe fürs Portal, mit Anmeldungen"
        actions={<Button className="h-10" onClick={() => open({ neu: "1" })}><Plus className="mr-1 h-4 w-4" />Neues Event</Button>} />
      <ListDetailLayout search={q} onSearch={setQ} searchPlaceholder="Events suchen …"
        filters={
          <div className="flex gap-1">
            {(["kommend", "vorbei", "alle"] as const).map((w) => (
              <button key={w} onClick={() => setWhen(w)} className={`h-9 flex-1 rounded-lg text-sm ${when === w ? "bg-primary text-primary-foreground" : "hover:bg-[hsl(var(--admin-hover))]"}`}>{{ kommend: "Kommend", vorbei: "Vorbei", alle: "Alle" }[w]}</button>
            ))}
          </div>
        }
        list={isLoading ? <p className="p-4 text-sm text-muted-foreground">Lädt …</p> : !list.length ? <p className="p-4 text-sm text-muted-foreground">Keine Events.</p> : (
          <ul>
            {list.map((e) => (
              <li key={e.id}>
                <button onClick={() => open({ id: e.id })} className={`flex w-full items-center gap-3 border-b border-border px-3 py-3 text-left hover:bg-[hsl(var(--admin-hover))] ${e.id === selId && !isNew ? "bg-[hsl(var(--admin-hover))]" : ""}`}>
                  <DateBlock iso={e.start_at} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{e.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{e.location || "Kein Ort"} · {(regCounts as any)[e.id] ?? 0}/{e.capacity ?? "∞"} Anmeldungen</p>
                  </div>
                  {eventChip(e)}
                </button>
              </li>
            ))}
          </ul>
        )}
        detail={showDetail ? (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{isNew ? "Neues Event" : form.title || "Event"}</h2>
              {!isNew && current && (
                <div className="flex gap-2">
                  <Button variant="outline" className="h-10" asChild><a href="/portal/events" target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Im Portal</a></Button>
                  <Button variant="outline" className="h-10" onClick={() => open({ neu: "1", id: current.id, vorlage: "1" })}><Copy className="mr-1 h-4 w-4" />Duplizieren</Button>
                  <Button variant="outline" className="h-10" onClick={() => setTrash(true)} aria-label="In den Papierkorb"><Trash2 className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="anmeldungen" disabled={isNew}>Anmeldungen</TabsTrigger>
                <TabsTrigger value="einstellungen">Anmelde-Einstellungen</TabsTrigger>
              </TabsList>
              <TabsContent value="details" className="space-y-4">
                <div className="space-y-1.5"><Label htmlFor="ev-t">Titel</Label><Input id="ev-t" value={form.title} onChange={(e) => set("title", e.target.value)} className="h-10" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label htmlFor="ev-s">Beginn</Label><Input id="ev-s" type="datetime-local" value={form.start_at} onChange={(e) => set("start_at", e.target.value)} className="h-10" /></div>
                  <div className="space-y-1.5"><Label htmlFor="ev-e">Ende (optional)</Label><Input id="ev-e" type="datetime-local" value={form.end_at} onChange={(e) => set("end_at", e.target.value)} className="h-10" /></div>
                  <div className="space-y-1.5"><Label htmlFor="ev-l">Ort</Label><Input id="ev-l" value={form.location} onChange={(e) => set("location", e.target.value)} className="h-10" /></div>
                  <div className="space-y-1.5"><Label htmlFor="ev-lu">Link zum Ort (Karte oder Online-Meeting)</Label><Input id="ev-lu" value={form.location_url} onChange={(e) => set("location_url", e.target.value)} className="h-10" /></div>
                  <div className="space-y-1.5"><Label>Kategorie</Label>
                    <Select value={form.category_id || "none"} onValueChange={(v) => set("category_id", v === "none" ? "" : v)}>
                      <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="none">Keine</SelectItem>{categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5"><Label>Ansprechperson</Label>
                    <Select value={form.contact_person_id || "none"} onValueChange={(v) => set("contact_person_id", v === "none" ? "" : v)}>
                      <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="none">Keine</SelectItem>{team.map((m: any) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5"><Label>Beschreibung</Label><RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Worum geht es?" /></div>
                <div className="space-y-1.5">
                  <Label>Bild</Label>
                  {form.cover_image_url ? (
                    <div className="relative aspect-[16/9] max-w-md overflow-hidden rounded-xl border border-border">
                      <img src={form.cover_image_url} alt="" className="h-full w-full object-cover" />
                      <div className="absolute right-2 top-2 flex gap-2"><Button size="sm" variant="outline" className="bg-card" onClick={() => setPicker(true)}>Ersetzen</Button><Button size="sm" variant="outline" className="bg-card" onClick={() => set("cover_image_url", "")} aria-label="Bild entfernen"><Trash2 className="h-4 w-4" /></Button></div>
                    </div>
                  ) : <Button variant="outline" className="h-10" onClick={() => setPicker(true)}><ImageIcon className="mr-1 h-4 w-4" />Bild aus der Mediathek</Button>}
                </div>
                <label className="flex items-center gap-3 text-sm"><Switch checked={form.published} onCheckedChange={(v) => set("published", v)} />Im Portal veröffentlicht</label>
              </TabsContent>
              <TabsContent value="anmeldungen">{current && <Registrations event={current} />}</TabsContent>
              <TabsContent value="einstellungen" className="space-y-4">
                <label className="flex items-center gap-3 text-sm"><Switch checked={form.registration_enabled} onCheckedChange={(v) => set("registration_enabled", v)} />Anmeldung im Portal möglich</label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label htmlFor="ev-d">Anmeldeschluss</Label><Input id="ev-d" type="datetime-local" value={form.registration_deadline} onChange={(e) => set("registration_deadline", e.target.value)} className="h-10" /></div>
                  <div className="space-y-1.5"><Label htmlFor="ev-c">Max. Plätze</Label><Input id="ev-c" type="number" min={1} placeholder="unbegrenzt" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} className="h-10" /></div>
                </div>
                <div className="space-y-1.5"><Label htmlFor="ev-ct">Bestätigungstext bei der Anmeldung</Label><Textarea id="ev-ct" rows={3} value={form.confirmation_text} onChange={(e) => set("confirmation_text", e.target.value)} /></div>
                <QuestionsEditor value={form.confirmation_questions} onChange={(v) => set("confirmation_questions", v)} />
              </TabsContent>
            </Tabs>
          </div>
        ) : undefined}
        emptyDetail={<EmptyState title="Wähle ein Event" description="Links ein Event anklicken oder ein neues erstellen." />} />

      {showDetail && tab !== "anmeldungen" && (
        <div className="sticky bottom-0 z-30 -mx-8 mt-6 border-t border-border bg-card/95 backdrop-blur">
          <div className="flex items-center justify-end gap-2 px-6 py-3">
            {dirty && <span className="mr-auto text-sm text-muted-foreground">Ungespeicherte Änderungen</span>}
            <Button variant="outline" className="h-10" disabled={!dirty} onClick={() => { if (isNew) setParams({}, { replace: true }); else if (current) setForm(fromRow(current)); setDirty(false); }}>Verwerfen</Button>
            <Button className="h-10" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Speichert …" : "Speichern"}</Button>
          </div>
        </div>
      )}
      <MediaPickerModal open={picker} onClose={() => setPicker(false)} accept="image" title="Bild wählen" onSelect={(u) => { set("cover_image_url", u); setPicker(false); }} />
      <UnsavedChangesDialog open={!!pending} onContinue={() => setPending(null)} onDiscard={() => { const f = pending; setPending(null); setDirty(false); f?.(); }} />
      {current && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="events" recordId={current.id} label={current.title} onDone={() => { setDirty(false); setParams({}, { replace: true }); }} />}
    </div>
  );
};

const QuestionsEditor = ({ value, onChange }: { value: Q[]; onChange: (v: Q[]) => void }) => {
  const up = (i: number, p: Partial<Q>) => onChange(value.map((q, j) => (j === i ? { ...q, ...p } : q)));
  return (
    <div className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Formularfelder bei der Anmeldung</p>
        <Button size="sm" variant="outline" onClick={() => onChange([...value, { id: crypto.randomUUID(), type: "text", question: "", required: true, options: [] }])}><Plus className="mr-1 h-4 w-4" />Feld</Button>
      </div>
      {!value.length && <p className="text-xs text-muted-foreground">Keine zusätzlichen Fragen.</p>}
      {value.map((q, i) => (
        <div key={q.id} className="space-y-2 rounded-lg border border-border bg-[hsl(var(--admin-hover))]/40 p-3">
          <div className="flex gap-2">
            <Input value={q.question} onChange={(e) => up(i, { question: e.target.value })} placeholder={`Frage ${i + 1}`} className="h-10" />
            <Select value={q.type} onValueChange={(t) => up(i, { type: t as Q["type"], options: t === "text" ? [] : q.options?.length ? q.options : ["", ""] })}>
              <SelectTrigger className="h-10 w-44"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="text">Freitext</SelectItem><SelectItem value="single">Eine Auswahl</SelectItem><SelectItem value="multi">Mehrfachauswahl</SelectItem></SelectContent>
            </Select>
            <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Feld entfernen"><Trash2 className="h-4 w-4" /></Button>
          </div>
          {q.type !== "text" && (
            <div className="space-y-1 pl-2">
              {q.options.map((o, oi) => (
                <div key={oi} className="flex gap-1">
                  <Input value={o} onChange={(e) => up(i, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })} placeholder={`Option ${oi + 1}`} className="h-9" />
                  <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => up(i, { options: q.options.filter((_, k) => k !== oi) })} aria-label="Option entfernen"><X className="h-3 w-3" /></Button>
                </div>
              ))}
              <Button size="sm" variant="ghost" onClick={() => up(i, { options: [...q.options, ""] })}><Plus className="mr-1 h-3 w-3" />Option</Button>
            </div>
          )}
          <label className="flex items-center gap-2 text-xs"><Switch checked={q.required} onCheckedChange={(v) => up(i, { required: v })} />Pflichtfeld</label>
        </div>
      ))}
    </div>
  );
};

const csvEscape = (v: any) => { const s = v == null ? "" : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

const Registrations = ({ event }: { event: any }) => {
  const qc = useQueryClient();
  const [view, setView] = useState<"liste" | "auswertung">("liste");
  const questions: Q[] = Array.isArray(event.confirmation_questions) ? event.confirmation_questions : [];
  const { data: regs = [], isLoading } = useQuery({
    queryKey: ["event-registrations", event.id],
    queryFn: async () => {
      const { data } = await supabase.from("event_registrations").select("*").eq("event_id", event.id).order("created_at");
      const ids = (data ?? []).map((r) => r.user_id);
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id, display_name").in("id", ids) : { data: [] as any[] };
      const map = Object.fromEntries((profs ?? []).map((p: any) => [p.id, p.display_name]));
      return (data ?? []).map((r: any) => ({ ...r, name: map[r.user_id] || r.user_id }));
    },
  });
  const [del, setDel] = useState<any>(null);
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("event_registrations").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Anmeldung entfernt"); qc.invalidateQueries({ queryKey: ["event-registrations"] }); qc.invalidateQueries({ queryKey: ["event-reg-counts"] }); setDel(null); },
    onError: (e: any) => toast.error(e.message),
  });
  const answer = (r: any, q: Q) => { const a = r.answers?.[q.id]; return a == null ? "" : Array.isArray(a) ? a.join(" | ") : String(a); };
  const exportCSV = () => {
    const rows = [["Name", "Angemeldet am", "Notiz", ...questions.map((q) => q.question)],
      ...regs.map((r: any) => [r.name, new Date(r.created_at).toLocaleString("de-CH"), r.note || "", ...questions.map((q) => answer(r, q))])];
    const blob = new Blob(["\ufeff" + rows.map((row) => row.map(csvEscape).join(";")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `anmeldungen-${event.slug || "event"}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
    toast.success("CSV exportiert");
  };
  const full = event.capacity && regs.length >= event.capacity;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm"><span className="font-bold">{regs.length}</span>{event.capacity ? ` von ${event.capacity}` : ""} angemeldet{full ? " · ausgebucht" : ""}</p>
        {questions.length > 0 && (
          <div className="ml-2 flex gap-1">
            {(["liste", "auswertung"] as const).map((v) => <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => setView(v)}>{v === "liste" ? "Teilnehmende" : "Auswertung"}</Button>)}
          </div>
        )}
        <Button variant="outline" className="ml-auto h-10" onClick={exportCSV} disabled={!regs.length}><Download className="mr-1 h-4 w-4" />CSV exportieren</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Lädt …</p> : !regs.length ? <EmptyState title="Noch keine Anmeldungen" /> : view === "liste" ? (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground"><tr className="border-b border-border">
              <th className="px-3 py-2">Name</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Angemeldet am</th>
              {questions.map((q) => <th key={q.id} className="px-3 py-2">{q.question}</th>)}<th className="px-3 py-2">Notiz</th><th />
            </tr></thead>
            <tbody>
              {regs.map((r: any) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2 font-semibold">{r.name}</td>
                  <td className="px-3 py-2"><StatusChip status="published" label="Angemeldet" /></td>
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{new Date(r.created_at).toLocaleString("de-CH", { dateStyle: "short", timeStyle: "short" })}</td>
                  {questions.map((q) => <td key={q.id} className="px-3 py-2 text-muted-foreground">{answer(r, q)}</td>)}
                  <td className="px-3 py-2 text-muted-foreground">{r.note}</td>
                  <td className="px-3 py-2 text-right"><Button size="sm" variant="ghost" onClick={() => setDel(r)} aria-label="Anmeldung entfernen"><Trash2 className="h-4 w-4" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, i) => {
            const answers = regs.map((r: any) => r.answers?.[q.id]).filter((a: any) => a != null && a !== "");
            const counts: Record<string, number> = {};
            answers.forEach((a: any) => (Array.isArray(a) ? a : [a]).forEach((x: string) => { counts[x] = (counts[x] || 0) + 1; }));
            return (
              <div key={q.id} className="rounded-xl border border-border p-4">
                <p className="text-xs uppercase text-muted-foreground">Frage {i + 1} · {answers.length} Antworten</p>
                <p className="mb-2 font-semibold">{q.question}</p>
                {q.type === "text" ? answers.map((a: string, k: number) => <p key={k} className="mb-1 rounded bg-[hsl(var(--admin-hover))] px-3 py-1.5 text-sm">«{a}»</p>) : q.options.map((o) => {
                  const pct = answers.length ? Math.round(((counts[o] || 0) / answers.length) * 100) : 0;
                  return (
                    <div key={o} className="mb-1.5"><div className="flex justify-between text-sm"><span>{o}</span><span className="text-muted-foreground">{counts[o] || 0} · {pct}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--admin-hover))]"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div></div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Anmeldung entfernen?</AlertDialogTitle>
            <AlertDialogDescription>Die Anmeldung von «{del?.name}» wird endgültig entfernt (wie bisher).</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="h-10">Abbrechen</AlertDialogCancel>
            <AlertDialogAction className="h-10" onClick={(e) => { e.preventDefault(); remove.mutate(del.id); }}>Entfernen</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
export default AdminEventsPage;
