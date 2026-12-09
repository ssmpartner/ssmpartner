import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ListDetailLayout from "@/components/admin/ui/ListDetailLayout";
import StatusChip from "@/components/admin/ui/StatusChip";
import EmptyState from "@/components/admin/ui/EmptyState";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PdfFlipbook } from "@/components/starterbrief/PdfFlipbook";
import { signedStarterbriefUrl } from "@/lib/starterbrief";

/** Starterbrief editions: same writes as before (is_published / is_public only), new list + editor layout. */
const StarterbriefPanel = () => {
  const qc = useQueryClient();
  const [sel, setSel] = useState<string | "neu" | null>(null);
  const [q, setQ] = useState("");
  const { data: editions = [], isLoading } = useQuery({
    queryKey: ["admin-starterbrief"],
    queryFn: async () => { const { data, error } = await supabase.from("starterbrief_editions").select("*").order("created_at", { ascending: false }); if (error) throw error; return data; },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-starterbrief"] }); qc.invalidateQueries({ queryKey: ["starterbrief-editions"] }); };
  const current = editions.find((e) => e.id === sel);
  useEffect(() => { if (!sel && editions.length) setSel((editions.find((e) => e.is_published) ?? editions[0]).id); }, [editions, sel]);

  const list = editions.filter((e) => !q || e.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <ListDetailLayout search={q} onSearch={setQ} searchPlaceholder="Ausgaben suchen …"
      filters={<Button variant="outline" className="h-10 w-full" onClick={() => setSel("neu")}><Plus className="mr-1 h-4 w-4" />Neue Ausgabe hochladen</Button>}
      list={isLoading ? <p className="p-4 text-sm text-muted-foreground">Lädt …</p> : !list.length ? <p className="p-4 text-sm text-muted-foreground">Noch keine Ausgaben.</p> : (
        <ul>{list.map((e) => (
          <li key={e.id}><button onClick={() => setSel(e.id)} className={`flex w-full items-center justify-between gap-2 border-b border-border px-4 py-3 text-left hover:bg-[hsl(var(--admin-hover))] ${sel === e.id ? "bg-[hsl(var(--admin-hover))]" : ""}`}>
            <div className="min-w-0"><p className="truncate font-semibold">{e.title}</p><p className="text-xs text-muted-foreground">Erstellt {new Date(e.created_at).toLocaleDateString("de-CH")}{e.is_public === false ? " · nur angemeldet" : " · öffentlich"}</p></div>
            {e.is_published ? <StatusChip status="published" label="Publiziert" /> : <StatusChip status="archived" label="Archiv" />}
          </button></li>
        ))}</ul>
      )}
      detail={sel === "neu" ? <UploadForm onDone={(id) => { refresh(); setSel(id); }} /> : current ? <EditionEditor key={current.id} edition={current} onChanged={refresh} onRemoved={() => setSel(null)} /> : undefined}
      emptyDetail={<EmptyState title="Wähle eine Ausgabe" description="Links eine Ausgabe anklicken oder eine neue hochladen." />} />
  );
};

const EditionEditor = ({ edition, onChanged, onRemoved }: { edition: any; onChanged: () => void; onRemoved: () => void }) => {
  const [title, setTitle] = useState(edition.title);
  const [description, setDescription] = useState(edition.description ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [trash, setTrash] = useState(false);
  const dirty = title !== edition.title || description !== (edition.description ?? "");
  const update = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => { const { error } = await supabase.from("starterbrief_editions").update(patch as any).eq("id", edition.id); if (error) throw error; return patch; },
    onSuccess: (p: any) => {
      onChanged();
      toast.success("is_published" in p ? (p.is_published ? "Publiziert" : "Ins Archiv verschoben") : "is_public" in p ? (p.is_public ? "Öffentlich sichtbar (ohne Anmeldung)" : "Nur für angemeldete Benutzer") : "Gespeichert");
    },
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{edition.title}</h2>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10" onClick={async () => { try { setPreview(await signedStarterbriefUrl(edition.pdf_url)); } catch (e: any) { toast.error(e.message); } }}><Eye className="mr-1 h-4 w-4" />Vorschau</Button>
          <Button variant="outline" className="h-10" onClick={() => setTrash(true)} aria-label="In den Papierkorb"><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="space-y-3 rounded-xl border border-border p-4">
        <label className="flex items-start justify-between gap-3 text-sm"><span><span className="font-semibold">Im Portal publiziert</span><span className="block text-xs text-muted-foreground">Es ist immer nur eine Ausgabe publiziert, die anderen bleiben im Archiv.</span></span>
          <Switch checked={edition.is_published} disabled={update.isPending} onCheckedChange={(v) => update.mutate({ is_published: v })} /></label>
        <label className="flex items-start justify-between gap-3 text-sm"><span><span className="font-semibold">Öffentlich</span><span className="block text-xs text-muted-foreground">Ohne Anmeldung sichtbar. Aus = nur für angemeldete Benutzer.</span></span>
          <Switch checked={edition.is_public !== false} disabled={update.isPending} onCheckedChange={(v) => update.mutate({ is_public: v })} /></label>
      </div>
      <div className="space-y-1.5"><Label htmlFor="sb-t">Titel</Label><Input id="sb-t" value={title} onChange={(e) => setTitle(e.target.value)} className="h-10" /></div>
      <div className="space-y-1.5"><Label htmlFor="sb-d">Kurzbeschreibung</Label><Textarea id="sb-d" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="h-10" disabled={!dirty} onClick={() => { setTitle(edition.title); setDescription(edition.description ?? ""); }}>Verwerfen</Button>
        <Button className="h-10" disabled={!dirty || !title.trim() || update.isPending} onClick={() => update.mutate({ title: title.trim(), description: description || null })}>Speichern</Button>
      </div>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-6xl"><DialogHeader><DialogTitle>{edition.title}</DialogTitle></DialogHeader>{preview && <PdfFlipbook url={preview} title={edition.title} />}</DialogContent>
      </Dialog>
      <MoveToTrashDialog open={trash} onOpenChange={setTrash} table="starterbrief_editions" recordId={edition.id} label={edition.title} onDone={() => { onChanged(); onRemoved(); }} />
    </div>
  );
};

const UploadForm = ({ onDone }: { onDone: (id: string) => void }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const xhrUpload = (path: string, f: File, token: string) => new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/starterbrief/${path}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload fehlgeschlagen (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Netzwerkfehler beim Upload"));
    xhr.send(f);
  });
  const upload = async (f: File | null) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return toast.error("Bitte eine PDF-Datei wählen");
    const t = title.trim() || f.name.replace(/\.pdf$/i, "");
    setBusy(true); setProgress(0);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) throw new Error("Nicht angemeldet");
      const path = `${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      await xhrUpload(path, f, token);
      const { data, error } = await supabase.from("starterbrief_editions").insert({ title: t, description: description || null, pdf_url: path, created_by: sess.session?.user.id }).select("id").single();
      if (error) throw error;
      toast.success(`«${t}» hochgeladen. Schalte «Im Portal publiziert» ein, damit es erscheint.`);
      onDone(data.id);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Neue Ausgabe</h2>
      <div className="space-y-1.5"><Label htmlFor="sb-nt">Titel (optional, sonst Dateiname)</Label><Input id="sb-nt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Starterbrief 2027" className="h-10" /></div>
      <div className="space-y-1.5"><Label htmlFor="sb-nd">Kurzbeschreibung (optional)</Label><Textarea id="sb-nd" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files?.[0] ?? null); }}
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-8 hover:bg-[hsl(var(--admin-hover))]">
        <Upload className="h-6 w-6 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">{busy ? "Wird hochgeladen …" : "PDF hierher ziehen oder klicken, der Upload startet sofort"}</span>
        <input type="file" accept="application/pdf" className="hidden" disabled={busy} onChange={(e) => { upload(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      </label>
      {busy && (
        <div className="space-y-1">
          <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--admin-hover))]"><div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div>
          <p className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />{progress < 100 ? `${progress}% hochgeladen` : "Wird gespeichert …"}</p>
        </div>
      )}
    </div>
  );
};
export default StarterbriefPanel;
