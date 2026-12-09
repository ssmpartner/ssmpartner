import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import TabHub from "@/components/admin/ui/TabHub";
import EditDrawer from "@/components/admin/ui/EditDrawer";
import StatusChip from "@/components/admin/ui/StatusChip";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { UnsavedChangesDialog } from "@/components/admin/ui/UnsavedChangesGuard";
import { SortableList, saveSortOrder } from "@/components/admin/ui/SortableList";
import EmptyState from "@/components/admin/ui/EmptyState";
import { RichTextEditor } from "@/components/RichTextEditor";
import MediaPickerModal from "@/components/MediaPickerModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, ChevronDown, ChevronRight, FileImage, FileVideo, Plus, Trash2, Video } from "lucide-react";
import { jobStatus, JOB_STATUS_LABEL, type JobStatus } from "@/lib/jobStatus";

/* ───────────── Stellen ───────────── */
type Job = { id: string; title: string; location: string | null; workload: string | null; department: string | null; active: boolean; sort_order: number;
  description_de: string | null; description_fr: string | null; description_it: string | null; description_en: string | null; publish_from: string | null; publish_until: string | null };
const emptyJob = { title: "", location: "", workload: "", department: "auto", active: true, description_de: "", description_fr: "", description_it: "", description_en: "", publish_from: "", publish_until: "" };
type JobForm = typeof emptyJob;
const CHIP: Record<JobStatus, "published" | "scheduled" | "archived" | "draft"> = { published: "published", scheduled: "scheduled", expired: "archived", inactive: "draft" };
const deptLabel = (d: string | null) => d === "aussendienst" ? "Aussendienst" : d === "innendienst" ? "Operations / Innendienst" : "Automatisch";
const toLocal = (iso: string | null) => iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
const LANGS = [["de", "Deutsch"], ["fr", "Französisch"], ["it", "Italienisch"], ["en", "Englisch"]] as const;

function Stellen() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "all";
  const [edit, setEdit] = useState<Job | "new" | null>(null);
  const [form, setForm] = useState<JobForm>(emptyJob);
  const [initial, setInitial] = useState<JobForm>(emptyJob);
  const [ask, setAsk] = useState(false);
  const [trash, setTrash] = useState(false);
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["admin-jobs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("job_positions").select("*").order("sort_order");
      if (error) throw error;
      return data as Job[];
    },
  });
  const open = (j: Job | "new") => {
    const f = j === "new" ? emptyJob : { title: j.title, location: j.location || "", workload: j.workload || "", department: j.department || "auto", active: j.active,
      description_de: j.description_de || "", description_fr: j.description_fr || "", description_it: j.description_it || "", description_en: j.description_en || "",
      publish_from: toLocal(j.publish_from), publish_until: toLocal(j.publish_until) };
    setForm(f); setInitial(f); setEdit(j);
  };
  useEffect(() => {
    if (params.get("neu")) { open("new"); setParams((p) => { const n = new URLSearchParams(p); n.delete("neu"); return n; }, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const close = () => { setEdit(null); setAsk(false); };

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form, publish_from: form.publish_from ? new Date(form.publish_from).toISOString() : null, publish_until: form.publish_until ? new Date(form.publish_until).toISOString() : null };
      const { error } = edit === "new" ? await supabase.from("job_positions").insert({ ...payload, sort_order: jobs.length })
        : await supabase.from("job_positions").update(payload).eq("id", (edit as Job).id);
      if (error) throw error;
    },
    onSuccess: () => { ["admin-jobs", "career-jobs", "home-job-count"].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); toast.success("Stelle gespeichert"); close(); },
    onError: (e: any) => toast.error("Speichern fehlgeschlagen: " + e.message),
  });
  const shown = jobs.filter((j) => status === "all" || jobStatus(j) === status);
  const set = (k: keyof JobForm) => (v: any) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Select value={status} onValueChange={(v) => setParams((p) => { const n = new URLSearchParams(p); v === "all" ? n.delete("status") : n.set("status", v); return n; }, { replace: true })}>
          <SelectTrigger className="h-10 w-[200px] bg-card" aria-label="Status filtern"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Alle Status</SelectItem>{(Object.keys(JOB_STATUS_LABEL) as JobStatus[]).map((s) => <SelectItem key={s} value={s}>{JOB_STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
        </Select>
        <Button className="h-10" onClick={() => open("new")}><Plus className="mr-1 h-4 w-4" />Neue Stelle</Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Lädt …</p> : shown.length === 0 ? (
        <EmptyState icon={Briefcase} title="Keine Stellen" description="In dieser Ansicht gibt es keine Stellen." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Titel</TableHead><TableHead>Abteilung</TableHead><TableHead>Ort</TableHead><TableHead>Pensum</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {shown.map((j) => {
                const st = jobStatus(j);
                return (
                  <TableRow key={j.id} className="cursor-pointer hover:bg-[hsl(var(--admin-hover))]" onClick={() => open(j)}>
                    <TableCell className="font-semibold">{j.title}</TableCell>
                    <TableCell>{deptLabel(j.department)}</TableCell>
                    <TableCell>{j.location || "–"}</TableCell>
                    <TableCell>{j.workload || "–"}</TableCell>
                    <TableCell><StatusChip status={CHIP[st]} label={JOB_STATUS_LABEL[st]} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <EditDrawer open={!!edit} onOpenChange={(o) => { if (!o) dirty ? setAsk(true) : close(); }}
        title={edit === "new" ? "Neue Stelle" : form.title || "Stelle"} description="Erscheint auf der Karriereseite, wenn aktiv und im Veröffentlichungszeitraum."
        onSave={() => { if (!form.title.trim()) return toast.error("Bitte einen Titel eingeben"); save.mutate(); }} saving={save.isPending}
        tabs={[
          { value: "angaben", label: "Angaben", content: (
            <div className="space-y-4">
              <div className="space-y-1.5"><Label htmlFor="job-title">Titel</Label><Input id="job-title" className="h-10" value={form.title} onChange={(e) => set("title")(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Abteilung</Label>
                <Select value={form.department} onValueChange={set("department")}>
                  <SelectTrigger className="h-10" aria-label="Abteilung"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="auto">Automatisch erkennen</SelectItem><SelectItem value="innendienst">Operations / Innendienst</SelectItem><SelectItem value="aussendienst">Aussendienst</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="job-loc">Ort</Label><Input id="job-loc" className="h-10" value={form.location} onChange={(e) => set("location")(e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="job-wl">Pensum</Label><Input id="job-wl" className="h-10" value={form.workload} onChange={(e) => set("workload")(e.target.value)} placeholder="z. B. 80–100 %" /></div>
              </div>
              {edit !== "new" && <Button variant="outline" className="h-10" onClick={() => setTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>}
            </div>
          ) },
          { value: "beschreibung", label: "Beschreibung", content: (
            <Tabs defaultValue="de">
              <TabsList className="mb-3">{LANGS.map(([l]) => <TabsTrigger key={l} value={l}>{l.toUpperCase()}</TabsTrigger>)}</TabsList>
              {LANGS.map(([l, name]) => (
                <TabsContent key={l} value={l}>
                  <Label className="mb-1.5 block">Beschreibung {name}</Label>
                  <RichTextEditor value={(form as any)[`description_${l}`]} onChange={set(`description_${l}` as keyof JobForm)} placeholder="Aufgaben, Profil, Angebot …" />
                </TabsContent>
              ))}
            </Tabs>
          ) },
          { value: "veroeffentlichung", label: "Veröffentlichung", content: (
            <div className="space-y-4">
              <label className="flex items-center gap-3 text-sm"><Switch checked={form.active} onCheckedChange={set("active")} />Stelle ist aktiv</label>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="job-from">Sichtbar von</Label><Input id="job-from" type="datetime-local" className="h-10" value={form.publish_from} onChange={(e) => set("publish_from")(e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="job-until">Sichtbar bis</Label><Input id="job-until" type="datetime-local" className="h-10" value={form.publish_until} onChange={(e) => set("publish_until")(e.target.value)} /></div>
              </div>
              <p className="text-xs text-muted-foreground">Leer lassen = sofort bzw. unbefristet sichtbar. Status jetzt: {JOB_STATUS_LABEL[jobStatus({ active: form.active, publish_from: form.publish_from || null, publish_until: form.publish_until || null })]}.</p>
            </div>
          ) },
        ]} />
      <UnsavedChangesDialog open={ask} onContinue={() => setAsk(false)} onDiscard={close} onSave={() => { setAsk(false); save.mutate(); }} />
      {edit && edit !== "new" && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="job_positions" recordId={edit.id} label={edit.title} onDone={close} />}
    </>
  );
}

/* ───────────── Videos ───────────── */
type Vid = { id: string; title: string; image_url: string | null; video_url: string | null; active: boolean; sort_order: number };
function Videos() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-career-videos"],
    queryFn: async () => { const { data, error } = await supabase.from("career_videos").select("*").order("sort_order"); if (error) throw error; return data as Vid[]; },
  });
  const [items, setItems] = useState<Vid[]>([]);
  useEffect(() => setItems(data), [data]);
  const [edit, setEdit] = useState<Vid | "new" | null>(null);
  const [form, setForm] = useState({ title: "", image_url: "", video_url: "", active: true });
  const [picker, setPicker] = useState<"image_url" | "video_url" | null>(null);
  const [trash, setTrash] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-career-videos"] }); qc.invalidateQueries({ queryKey: ["career-videos"] }); };
  const save = useMutation({
    mutationFn: async () => {
      const p = { title: form.title, image_url: form.image_url || null, video_url: form.video_url || null, active: form.active };
      const { error } = edit === "new" ? await supabase.from("career_videos").insert({ ...p, sort_order: items.length }) : await supabase.from("career_videos").update(p).eq("id", (edit as Vid).id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); setEdit(null); toast.success("Video gespeichert"); },
    onError: (e: any) => toast.error(e.message),
  });
  const reorder = async (next: Vid[]) => {
    setItems(next);
    try { await saveSortOrder("career_videos", next.map((v) => v.id)); refresh(); toast.success("Reihenfolge gespeichert"); } catch (e: any) { toast.error(e.message); refresh(); }
  };
  const openV = (v: Vid | "new") => { setForm(v === "new" ? { title: "", image_url: "", video_url: "", active: true } : { title: v.title, image_url: v.image_url || "", video_url: v.video_url || "", active: v.active }); setEdit(v); };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Ziehen zum Sortieren, Klick zum Bearbeiten.</p>
        <Button className="h-10" onClick={() => openV("new")}><Plus className="mr-1 h-4 w-4" />Neues Video</Button>
      </div>
      {items.length === 0 ? <EmptyState icon={Video} title="Noch keine Videos" /> : (
        <SortableList grid items={items} onReorder={reorder} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" renderItem={(v, handle, idx) => (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <button className="relative block aspect-[9/16] max-h-[320px] w-full bg-[hsl(var(--admin-hover))]" onClick={() => openV(v)}>
              {v.image_url ? <img src={v.image_url} alt={v.title} className={`h-full w-full object-cover ${v.active ? "" : "opacity-40"}`} /> : <span className="flex h-full items-center justify-center text-xs text-muted-foreground">Kein Vorschaubild</span>}
            </button>
            <div className="flex items-center gap-2 p-2.5">
              {handle}
              <span className="text-xs text-muted-foreground">#{idx + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{v.title || "Ohne Titel"}</span>
              {!v.active && <span className="text-[11px] text-muted-foreground">Inaktiv</span>}
            </div>
          </div>
        )} />
      )}
      <EditDrawer open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit === "new" ? "Neues Video" : "Video bearbeiten"} onSave={() => save.mutate()} saving={save.isPending}>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="vid-title">Titel</Label><Input id="vid-title" className="h-10" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          {(["image_url", "video_url"] as const).map((f) => (
            <div key={f} className="space-y-1.5">
              <Label>{f === "image_url" ? "Vorschaubild" : "Video"}</Label>
              <div className="flex gap-2">
                <Input className="h-10" value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} placeholder="Link oder aus Mediathek wählen" aria-label={f === "image_url" ? "Vorschaubild" : "Video"} />
                <Button type="button" variant="outline" className="h-10 shrink-0" onClick={() => setPicker(f)}>{f === "image_url" ? <FileImage className="mr-1 h-4 w-4" /> : <FileVideo className="mr-1 h-4 w-4" />}Mediathek</Button>
              </div>
            </div>
          ))}
          {form.image_url && <img src={form.image_url} alt="" className="h-40 rounded-lg object-cover" />}
          <label className="flex items-center gap-3 text-sm"><Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />Auf der Website zeigen</label>
          {edit && edit !== "new" && <Button variant="outline" className="h-10" onClick={() => setTrash(true)}><Trash2 className="mr-1 h-4 w-4" />In den Papierkorb</Button>}
        </div>
      </EditDrawer>
      <MediaPickerModal open={!!picker} onClose={() => setPicker(null)} accept={picker === "video_url" ? "video" : "image"} onSelect={(u) => setForm((x) => ({ ...x, [picker!]: u }))} />
      {edit && edit !== "new" && <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="career_videos" recordId={edit.id} label={edit.title || "Video"} onDone={() => setEdit(null)} />}
    </>
  );
}

/* ───────────── FAQ ───────────── */
type Faq = { id: string; active: boolean; sort_order: number } & Record<`question_${"de" | "fr" | "it" | "en"}` | `answer_${"de" | "fr" | "it" | "en"}`, string | null>;
const FAQ_FIELDS = ["question_de", "answer_de", "question_fr", "answer_fr", "question_it", "answer_it", "question_en", "answer_en"] as const;
function Faqs() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin-career-faqs"],
    queryFn: async () => { const { data, error } = await supabase.from("career_faqs").select("*").order("sort_order"); if (error) throw error; return data as Faq[]; },
  });
  const [items, setItems] = useState<Faq[]>([]);
  useEffect(() => setItems(data), [data]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [lang2, setLang2] = useState<"fr" | "it" | "en">("fr");
  const [trash, setTrash] = useState<Faq | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-career-faqs"] }); qc.invalidateQueries({ queryKey: ["career-faqs"] }); };
  const save = useMutation({
    mutationFn: async ({ id, p }: { id?: string; p: Record<string, any> }) => {
      const payload = { ...p, ...(p.question_de !== undefined ? { question: p.question_de, answer: p.answer_de ?? "" } : {}) };
      const { error } = id ? await supabase.from("career_faqs").update(payload).eq("id", id) : await supabase.from("career_faqs").insert({ ...payload, sort_order: items.length } as any);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Gespeichert"); setOpenId(null); },
    onError: (e: any) => toast.error(e.message),
  });
  const toggle = (f: Faq | "new") => {
    const id = f === "new" ? "new" : f.id;
    if (openId === id) return setOpenId(null);
    setOpenId(id);
    setForm(Object.fromEntries(FAQ_FIELDS.map((k) => [k, f === "new" ? "" : (f[k] ?? "")])));
  };
  const reorder = async (next: Faq[]) => {
    setItems(next);
    try { await saveSortOrder("career_faqs", next.map((f) => f.id)); refresh(); toast.success("Reihenfolge gespeichert"); } catch (e: any) { toast.error(e.message); refresh(); }
  };
  const editor = (id?: string) => (
    <div className="grid gap-4 border-t border-border p-4 md:grid-cols-2">
      {(["de", lang2] as const).map((l) => (
        <div key={l} className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{LANGS.find((x) => x[0] === l)![1]}</p>
          <div className="space-y-1.5"><Label htmlFor={`faq-${id}-q-${l}`}>Frage</Label><Input id={`faq-${id}-q-${l}`} className="h-10" value={form[`question_${l}`] ?? ""} onChange={(e) => setForm({ ...form, [`question_${l}`]: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor={`faq-${id}-a-${l}`}>Antwort</Label><Textarea id={`faq-${id}-a-${l}`} rows={4} value={form[`answer_${l}`] ?? ""} onChange={(e) => setForm({ ...form, [`answer_${l}`]: e.target.value })} /></div>
        </div>
      ))}
      <div className="flex justify-end gap-2 md:col-span-2">
        <Button variant="outline" className="h-10" onClick={() => setOpenId(null)}>Abbrechen</Button>
        <Button className="h-10" disabled={!form.question_de?.trim() || save.isPending} onClick={() => save.mutate({ id, p: form })}>Speichern</Button>
      </div>
    </div>
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm"><span className="text-muted-foreground">Zweite Sprache:</span>
          <Select value={lang2} onValueChange={(v) => setLang2(v as any)}>
            <SelectTrigger className="h-10 w-[160px]" aria-label="Zweite Sprache"><SelectValue /></SelectTrigger>
            <SelectContent>{LANGS.slice(1).map(([l, n]) => <SelectItem key={l} value={l}>{n}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button className="h-10" onClick={() => toggle("new")}><Plus className="mr-1 h-4 w-4" />Neue Frage</Button>
      </div>
      {openId === "new" && <div className="mb-3 rounded-xl border border-border bg-card"><p className="px-4 pt-3 font-semibold">Neue Frage</p>{editor()}</div>}
      <SortableList items={items} onReorder={reorder} className="space-y-2" renderItem={(f, handle) => (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center gap-2 p-2">
            {handle}
            <button className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[hsl(var(--admin-hover))]" onClick={() => toggle(f)}>
              {openId === f.id ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
              <span className={`truncate font-semibold ${f.active ? "" : "text-muted-foreground"}`}>{f.question_de || "Ohne Frage"}</span>
            </button>
            {!f[`question_${lang2}`] && <span className="rounded-full bg-[#EEEFE7] px-2 py-0.5 text-[11px] font-semibold text-[#6A7C76]">{lang2.toUpperCase()} fehlt</span>}
            <label className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground"><Switch checked={f.active} onCheckedChange={(v) => save.mutate({ id: f.id, p: { active: v } })} aria-label="Aktiv" />{f.active ? "Aktiv" : "Inaktiv"}</label>
            <Button size="icon" variant="ghost" className="h-9 w-9" title="In den Papierkorb" onClick={() => setTrash(f)}><Trash2 className="h-4 w-4" /></Button>
          </div>
          {openId === f.id && editor(f.id)}
        </div>
      )} />
      {trash && <MoveToTrashDialog open onOpenChange={(o) => !o && setTrash(null)} table="career_faqs" recordId={trash.id} label={trash.question_de || "Frage"} />}
    </>
  );
}

const AdminKarrierePage = () => (
  <TabHub title="Karriere" subtitle="Offene Stellen, Videos und FAQ der Karriereseite" tabs={[
    { value: "stellen", label: "Stellen", render: () => <Stellen /> },
    { value: "videos", label: "Videos", render: () => <Videos /> },
    { value: "faq", label: "FAQ", render: () => <Faqs /> },
  ]} />
);
export default AdminKarrierePage;
