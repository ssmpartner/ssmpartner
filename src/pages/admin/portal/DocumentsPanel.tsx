import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, FolderPlus, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import DocumentBrowser from "@/components/portal/DocumentBrowser";
import { CATEGORY_ICONS, categoryIcon } from "@/components/portal/documentIcons";
import { SortableList, saveSortOrder } from "@/components/admin/ui/SortableList";
import MoveToTrashDialog from "@/components/admin/ui/MoveToTrashDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_COMPANY, DOCUMENT_BUCKET, fetchCategories, safeFileName, type DocumentCategory, type PortalDocument } from "@/lib/portalDocuments";

const NONE = "__none";
// Forms stay open on an outside click so typed input is never lost by accident.
const keepOpen = { onInteractOutside: (e: Event) => e.preventDefault() };

/** Upload (new) or edit (existing) a document: title, category, company. */
const DocumentFormDialog = ({ open, doc, categories, onClose }: { open: boolean; doc: PortalDocument | null; categories: DocumentCategory[]; onClose: () => void }) => {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(NONE);
  const [company, setCompany] = useState(DEFAULT_COMPANY);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setFile(null); setTitle(doc?.title ?? ""); setCategoryId(doc?.category_id ?? NONE); setCompany(doc?.company ?? DEFAULT_COMPANY);
  }, [open, doc?.id]);

  const pick = (f: File | null) => { setFile(f); if (f && !title.trim()) setTitle(f.name.replace(/\.[^.]+$/, "")); };
  const save = async () => {
    if (!title.trim()) return toast.error("Bitte einen Titel eingeben");
    if (!doc && !file) return toast.error("Bitte eine Datei wählen");
    setBusy(true);
    try {
      const fields = { title: title.trim(), category_id: categoryId === NONE ? null : categoryId, company: company.trim() || DEFAULT_COMPANY };
      if (doc) {
        const { error } = await supabase.from("portal_documents").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", doc.id);
        if (error) throw error;
        toast.success("Dokument gespeichert");
      } else {
        const path = `${crypto.randomUUID()}/${safeFileName(file!.name)}`;
        const up = await supabase.storage.from(DOCUMENT_BUCKET).upload(path, file!, { contentType: file!.type || undefined });
        if (up.error) throw up.error;
        const { error } = await supabase.from("portal_documents").insert({
          ...fields, file_path: path, file_name: file!.name, mime_type: file!.type || null, size: file!.size,
          created_by: user!.id, created_by_name: profile?.display_name || user!.email || null,
        });
        if (error) { await supabase.storage.from(DOCUMENT_BUCKET).remove([path]); throw error; }
        toast.success(`«${fields.title}» hochgeladen`);
      }
      qc.invalidateQueries({ queryKey: ["portal-documents"] });
      onClose();
    } catch (e: any) { toast.error(e.message || "Speichern fehlgeschlagen"); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent {...keepOpen}>
        <DialogHeader>
          <DialogTitle>{doc ? "Dokument bearbeiten" : "Neues Dokument"}</DialogTitle>
          <DialogDescription>{doc ? doc.file_name : "Datei wählen, Titel und Kategorie festlegen."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!doc && (
            <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0] ?? null); }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-6 text-center hover:bg-muted">
              <Upload className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{file ? file.name : "Datei hierher ziehen oder klicken (max. 50 MB)"}</span>
              <input type="file" aria-label="Datei" className="hidden" disabled={busy} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            </label>
          )}
          <div className="space-y-1.5"><Label htmlFor="doc-title">Titel</Label><Input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-10" /></div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-cat">Kategorie</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="doc-cat" className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Ohne Kategorie</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label htmlFor="doc-company">Firma</Label><Input id="doc-company" value={company} onChange={(e) => setCompany(e.target.value)} className="h-10" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-10" disabled={busy} onClick={onClose}>Abbrechen</Button>
          <Button className="h-10" disabled={busy} onClick={save}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{doc ? "Speichern" : "Hochladen"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const CategoryFormDialog = ({ open, count, onClose }: { open: boolean; count: number; onClose: () => void }) => {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("folder");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(""); setIcon("folder"); } }, [open]);
  const save = async () => {
    if (!name.trim()) return toast.error("Bitte einen Namen eingeben");
    setBusy(true);
    const { error } = await supabase.from("document_categories").insert({ name: name.trim(), icon, sort_order: count });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Kategorie «${name.trim()}» angelegt`);
    qc.invalidateQueries({ queryKey: ["document-categories"] });
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent {...keepOpen}>
        <DialogHeader><DialogTitle>Neue Kategorie</DialogTitle><DialogDescription>Die Kategorie erscheint als Kachel in der Dokumentenablage.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="cat-name">Name</Label><Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} className="h-10" /></div>
          <div className="space-y-1.5">
            <Label>Symbol</Label>
            <div role="radiogroup" aria-label="Symbol" className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_ICONS).map(([key, { icon: Icon, label }]) => (
                <button key={key} type="button" role="radio" aria-checked={icon === key} aria-label={label} title={label} onClick={() => setIcon(key)}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border ${icon === key ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted"}`}>
                  <Icon className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-10" onClick={onClose}>Abbrechen</Button>
          <Button className="h-10" disabled={busy} onClick={save}>Anlegen</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const CategoryOrderDialog = ({ open, categories, onClose }: { open: boolean; categories: DocumentCategory[]; onClose: () => void }) => {
  const qc = useQueryClient();
  const [items, setItems] = useState(categories);
  useEffect(() => { if (open) setItems(categories); }, [open, categories]);
  const reorder = async (next: DocumentCategory[]) => {
    setItems(next);
    try { await saveSortOrder("document_categories", next.map((c) => c.id)); qc.invalidateQueries({ queryKey: ["document-categories"] }); }
    catch (e: any) { toast.error("Reihenfolge konnte nicht gespeichert werden: " + e.message); setItems(categories); }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Kategorien ordnen</DialogTitle><DialogDescription>Ziehe die Kategorien in die gewünschte Reihenfolge. Die Änderung wird sofort gespeichert.</DialogDescription></DialogHeader>
        <SortableList items={items} onReorder={reorder} className="space-y-2" renderItem={(c, handle) => {
          const Icon = categoryIcon(c.icon);
          return <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2 py-2">{handle}<Icon className="h-4 w-4 text-muted-foreground" /><span className="text-sm font-medium">{c.name}</span></div>;
        }} />
        <DialogFooter><Button className="h-10" onClick={onClose}>Fertig</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** Admin tab "Dokumentenablage": same table as the portal, plus upload, categories, edit and delete. */
const DocumentsPanel = () => {
  const { data: categories = [] } = useQuery({ queryKey: ["document-categories"], queryFn: fetchCategories });
  const [form, setForm] = useState<{ doc: PortalDocument | null } | null>(null);
  const [newCategory, setNewCategory] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [trash, setTrash] = useState<PortalDocument | null>(null);
  const btn = "inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground";
  return (
    <div>
      <DocumentBrowser
        toolbar={<>
          <Button className="h-10" onClick={() => setForm({ doc: null })}><Plus className="mr-1 h-4 w-4" />Neues Dokument</Button>
          <Button variant="outline" className="h-10" onClick={() => setNewCategory(true)}><FolderPlus className="mr-1 h-4 w-4" />Neue Kategorie</Button>
          <Button variant="outline" className="h-10" onClick={() => setOrdering(true)}><ArrowUpDown className="mr-1 h-4 w-4" />Kategorien ordnen</Button>
        </>}
        rowActions={(doc) => <>
          <button className={btn} onClick={() => setForm({ doc })} aria-label={`Bearbeiten: ${doc.title}`} title="Bearbeiten"><Pencil className="h-4 w-4" /></button>
          <button className={btn} onClick={() => setTrash(doc)} aria-label={`Löschen: ${doc.title}`} title="Löschen"><Trash2 className="h-4 w-4" /></button>
        </>}
      />
      <DocumentFormDialog open={!!form} doc={form?.doc ?? null} categories={categories} onClose={() => setForm(null)} />
      <CategoryFormDialog open={newCategory} count={categories.length} onClose={() => setNewCategory(false)} />
      <CategoryOrderDialog open={ordering} categories={categories} onClose={() => setOrdering(false)} />
      <MoveToTrashDialog open={!!trash} onOpenChange={(o) => !o && setTrash(null)} table="portal_documents" recordId={trash?.id} label={trash?.title} />
    </div>
  );
};
export default DocumentsPanel;
