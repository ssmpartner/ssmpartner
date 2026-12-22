import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, Loader2, Pin, PinOff, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PdfFlipbook } from "@/components/starterbrief/PdfFlipbook";
import {
  downloadDocument, fetchCategories, fetchDocuments, fileTypeLabel, filterDocuments, formatSize, isPdf, parseSort,
  signedDocumentUrl, sortDocuments, type DocumentSort, type PortalDocument,
} from "@/lib/portalDocuments";
import { AllIcon, categoryIcon } from "./documentIcons";
import { portalChip } from "./portalStyles";

const badgeTone = (type: string) => type === "PDF" ? "bg-portal-neg-bg text-portal-neg" : /^DOC/.test(type) ? "bg-portal-pos-bg text-portal-pos" : "bg-muted text-muted-foreground";

export const FileBadge = ({ doc }: { doc: Pick<PortalDocument, "file_name"> }) => (
  <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[8px] font-semibold tracking-wide ${badgeTone(fileTypeLabel(doc))}`}>
    {fileTypeLabel(doc)}
  </span>
);

export const useMyPins = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: pins = [] } = useQuery({
    queryKey: ["document-pins", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_document_pins").select("document_id").eq("user_id", user!.id);
      if (error) throw error;
      return data.map((p) => p.document_id);
    },
  });
  const toggle = useMutation({
    mutationFn: async (doc: PortalDocument) => {
      const pinned = pins.includes(doc.id);
      const { error } = pinned
        ? await supabase.from("user_document_pins").delete().eq("user_id", user!.id).eq("document_id", doc.id)
        : await supabase.from("user_document_pins").insert({ user_id: user!.id, document_id: doc.id });
      if (error) throw error;
      return pinned;
    },
    onSuccess: (wasPinned) => {
      qc.invalidateQueries({ queryKey: ["document-pins"] });
      qc.invalidateQueries({ queryKey: ["pinned-documents"] });
      toast.success(wasPinned ? "Nicht mehr angeheftet" : "Angeheftet – erscheint auf deiner Startseite");
    },
    onError: (e: any) => toast.error(e.message),
  });
  return { pins: new Set(pins), toggle };
};

export const DocumentPreviewDialog = ({ doc, onClose }: { doc: PortalDocument | null; onClose: () => void }) => {
  const { data: url, isError } = useQuery({
    queryKey: ["document-url", doc?.file_path],
    enabled: !!doc,
    queryFn: () => signedDocumentUrl(doc!.file_path),
  });
  return (
    <Dialog open={!!doc} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader><DialogTitle>{doc?.title}</DialogTitle></DialogHeader>
        {isError ? <p className="py-10 text-center text-sm text-muted-foreground">Die Vorschau konnte nicht geladen werden.</p>
          : url && doc ? <PdfFlipbook url={url} title={doc.title} />
          : <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
      </DialogContent>
    </Dialog>
  );
};

const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50";

/**
 * Document archive: category tiles, search, sortable table (list on phones), preview, download and personal pin.
 * Used by the portal page (`portal`: search sits in the page head, categories are chips with counts) and by the admin tab
 * (which adds toolbar buttons and edit/delete per row).
 */
const DocumentBrowser = ({ toolbar, rowActions, portal = false }: { toolbar?: React.ReactNode; rowActions?: (doc: PortalDocument) => React.ReactNode; portal?: boolean }) => {
  const [params, setParams] = useSearchParams();
  const categoryId = params.get("kategorie");
  const q = params.get("q") ?? "";
  const sort = parseSort(params.get("sort"));
  const setParam = (key: string, value: string | null) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  const { data: categories = [] } = useQuery({ queryKey: ["document-categories"], queryFn: fetchCategories });
  const { data: docs = [], isLoading, isError } = useQuery({ queryKey: ["portal-documents"], queryFn: fetchDocuments });
  const { pins, toggle } = useMyPins();
  const [preview, setPreview] = useState<PortalDocument | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories]);
  const shown = useMemo(() => sortDocuments(filterDocuments(docs, { q, categoryId }), sort), [docs, q, categoryId, sort]);

  const download = async (doc: PortalDocument) => {
    setBusy(doc.id);
    try { await downloadDocument(doc); } catch (e: any) { toast.error(e.message || "Download fehlgeschlagen"); } finally { setBusy(null); }
  };
  const toggleSort = (col: "name" | "datum") => setParam("sort", sort === col ? `-${col}` : sort === `-${col}` ? col : col === "datum" ? "-datum" : "name");
  const SortIcon = ({ col }: { col: "name" | "datum" }) => sort === col ? <ArrowUp className="h-3.5 w-3.5" /> : sort === `-${col}` ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
  const ariaSort = (col: "name" | "datum") => (sort === col ? "ascending" : sort === `-${col}` ? "descending" : "none") as "ascending" | "descending" | "none";

  const actions = (doc: PortalDocument) => (
    <div className="flex items-center justify-end gap-0.5">
      {isPdf(doc) && <button className={iconBtn} onClick={() => setPreview(doc)} aria-label={`Vorschau: ${doc.title}`} title="Vorschau"><Eye className="h-4 w-4" /></button>}
      <button className={iconBtn} disabled={busy === doc.id} onClick={() => download(doc)} aria-label={`Download: ${doc.title}`} title="Download">
        {busy === doc.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      </button>
      <button className={`${iconBtn} ${pins.has(doc.id) ? "text-primary" : ""}`} disabled={toggle.isPending} onClick={() => toggle.mutate(doc)}
        aria-pressed={pins.has(doc.id)} aria-label={`${pins.has(doc.id) ? "Nicht mehr anheften" : "Anheften"}: ${doc.title}`} title={pins.has(doc.id) ? "Nicht mehr anheften" : "Anheften"}>
        {pins.has(doc.id) ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
      </button>
      {rowActions?.(doc)}
    </div>
  );

  const tiles = [{ id: "", name: "Alle", Icon: AllIcon }, ...categories.map((c) => ({ id: c.id, name: c.name, Icon: categoryIcon(c.icon) }))];
  const sortLabel = { name: "A bis Z", "-name": "Z bis A", datum: "älteste zuerst", "-datum": "neueste zuerst" }[sort as string] ?? "";
  const summary = (
    <div className="flex items-center justify-between gap-3 px-4 py-4 text-sm text-portal-sage">
      <p><span className="font-semibold text-portal-green">{shown.length}</span> {shown.length === 1 ? "Dokument" : "Dokumente"}{sortLabel && ` · ${sortLabel}`}</p>
      <p>Angeheftet: <span className="font-semibold text-portal-green">{docs.filter((d) => pins.has(d.id)).length}</span></p>
    </div>
  );
  const date = (iso: string) => new Date(iso).toLocaleDateString("de-CH", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div>
      {!portal && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">{toolbar}</div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setParam("q", e.target.value || null)} placeholder="Dateiname suchen …" aria-label="Dateiname suchen"
            className="h-10 w-full rounded-full border border-border bg-card pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none" />
        </div>
      </div>}

      {portal ? (
        <div role="radiogroup" aria-label="Kategorie" className="mb-5 flex flex-wrap gap-2">
          {tiles.map(({ id, name }) => {
            const on = (categoryId ?? "") === id;
            return (
              <button key={id || "alle"} role="radio" aria-checked={on} onClick={() => setParam("kategorie", id || null)} className={portalChip(on)}>
                {name}<span className="text-xs font-normal opacity-70">{id ? docs.filter((d) => d.category_id === id).length : docs.length}</span>
              </button>
            );
          })}
        </div>
      ) : (
      <div role="radiogroup" aria-label="Kategorie" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {tiles.map(({ id, name, Icon }) => {
          const on = (categoryId ?? "") === id;
          return (
            <button key={id || "alle"} role="radio" aria-checked={on} onClick={() => setParam("kategorie", id || null)}
              className={`relative flex h-[76px] flex-col justify-between rounded-xl border bg-card p-3 text-left transition-shadow hover:shadow-md ${on ? "border-primary ring-1 ring-primary" : "border-border"}`}>
              <Icon className={`h-5 w-5 ${on ? "text-primary" : "text-muted-foreground"}`} />
              <span className={`absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full border ${on ? "border-primary" : "border-border"}`}>{on && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
              <span className="truncate text-sm font-medium text-foreground">{name}</span>
            </button>
          );
        })}
      </div>
      )}

      {isLoading ? <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        : isError ? <p className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">Die Dokumente konnten nicht geladen werden.</p>
        : shown.length === 0 ? <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">{docs.length ? "Keine Dokumente für diese Auswahl." : "Noch keine Dokumente vorhanden."}</p>
        : (
          <>
            <div className={`hidden overflow-x-auto bg-card md:block ${portal ? "rounded-[18px]" : "rounded-2xl border"}`}>
              {portal && summary}
              <table className="w-full text-sm">
                <thead>
                  <tr className={`border-b text-left ${portal ? "text-[11px] uppercase tracking-[0.14em] text-portal-sage [&_button]:uppercase [&_button]:tracking-[0.14em] [&_button]:font-semibold" : "text-foreground"}`}>
                    <th aria-sort={ariaSort("name")} className="px-4 py-3 font-semibold"><button className="inline-flex items-center gap-1.5" onClick={() => toggleSort("name")}>Dateiname <SortIcon col="name" /></button></th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Kategorie</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Firma</th>
                    <th className="whitespace-nowrap px-4 py-3 font-semibold">Erstellt von</th>
                    <th aria-sort={ariaSort("datum")} className="px-4 py-3 font-semibold"><button className="inline-flex items-center gap-1.5" onClick={() => toggleSort("datum")}>Datum <SortIcon col="datum" /></button></th>
                    <th className="px-4 py-3 text-right font-semibold"><span className={portal ? "" : "sr-only"}>Aktionen</span></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((d) => (
                    <tr key={d.id} className={`border-b last:border-0 ${portal ? "" : "odd:bg-muted/50"}`}>
                      <td className="w-full max-w-0 px-4 py-2"><div className="flex min-w-[180px] items-center gap-3"><FileBadge doc={d} /><div className="min-w-0"><p className="break-words font-medium text-foreground">{d.title}</p><p className="truncate text-xs text-muted-foreground">{[d.file_name, formatSize(d.size)].filter(Boolean).join(" · ")}</p></div></div></td>
                      <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{d.category_id ? catName[d.category_id] ?? "—" : "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{d.company}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{d.created_by_name || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">{date(d.created_at)}</td>
                      <td className="px-2 py-2">{actions(d)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden">
              <div className="mb-2 flex gap-2 text-xs">
                <button className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1.5" onClick={() => toggleSort("name")}>Name <SortIcon col="name" /></button>
                <button className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1.5" onClick={() => toggleSort("datum")}>Datum <SortIcon col="datum" /></button>
              </div>
              {portal && <div className="mb-2 overflow-hidden rounded-[18px] bg-card">{summary}</div>}
              <ul className={`divide-y overflow-hidden bg-card ${portal ? "rounded-[18px]" : "rounded-2xl border"}`}>
                {shown.map((d) => (
                  <li key={d.id} className="p-3">
                    <div className="flex items-start gap-3">
                      <FileBadge doc={d} />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium text-foreground">{d.title}</p>
                        <p className="text-xs text-muted-foreground">{[d.category_id ? catName[d.category_id] : null, d.company, date(d.created_at)].filter(Boolean).join(" · ")}</p>
                        {d.created_by_name && <p className="text-xs text-muted-foreground">Erstellt von {d.created_by_name}</p>}
                      </div>
                    </div>
                    <div className="mt-1">{actions(d)}</div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      <DocumentPreviewDialog doc={preview} onClose={() => setPreview(null)} />
    </div>
  );
};
export default DocumentBrowser;
