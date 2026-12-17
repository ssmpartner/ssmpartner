import { supabase } from "@/integrations/supabase/client";

export const DOCUMENT_BUCKET = "portal-documents";
export const DEFAULT_COMPANY = "SSM Partner AG";

export type DocumentCategory = { id: string; name: string; icon: string; sort_order: number };
export type PortalDocument = {
  id: string; title: string; file_path: string; file_name: string; mime_type: string | null; size: number | null;
  category_id: string | null; company: string; created_by: string | null; created_by_name: string | null;
  created_at: string; updated_at: string;
};

export const fileExtension = (fileName: string) => (fileName.includes(".") ? fileName.split(".").pop()!.toLowerCase() : "");
/** Short type label shown on the file icon (PDF, DOCX, XLSX …). */
export const fileTypeLabel = (doc: Pick<PortalDocument, "file_name">) => (fileExtension(doc.file_name) || "datei").toUpperCase().slice(0, 4);
export const isPdf = (doc: Pick<PortalDocument, "file_name" | "mime_type">) =>
  doc.mime_type === "application/pdf" || fileExtension(doc.file_name) === "pdf";

export const formatSize = (bytes?: number | null) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export type DocumentSort = "name" | "-name" | "datum" | "-datum";
export const DEFAULT_SORT: DocumentSort = "-datum";
export const parseSort = (v: string | null): DocumentSort => (["name", "-name", "datum", "-datum"].includes(v ?? "") ? (v as DocumentSort) : DEFAULT_SORT);

/** Category "alle"/empty keeps everything; the search matches title and file name. */
export function filterDocuments<T extends Pick<PortalDocument, "title" | "file_name" | "category_id">>(docs: T[], opts: { q?: string; categoryId?: string | null }) {
  const q = (opts.q ?? "").trim().toLowerCase();
  return docs.filter((d) => (!opts.categoryId || d.category_id === opts.categoryId) &&
    (!q || d.title.toLowerCase().includes(q) || d.file_name.toLowerCase().includes(q)));
}

export function sortDocuments<T extends Pick<PortalDocument, "title" | "created_at">>(docs: T[], sort: DocumentSort) {
  const dir = sort.startsWith("-") ? -1 : 1;
  const byName = sort.endsWith("name");
  return [...docs].sort((a, b) => dir * (byName
    ? a.title.localeCompare(b.title, "de-CH", { numeric: true, sensitivity: "base" })
    : a.created_at.localeCompare(b.created_at)));
}

/** All documents; pages through the list so more than 1000 rows still arrive. */
export async function fetchDocuments(): Promise<PortalDocument[]> {
  const all: PortalDocument[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("portal_documents").select("*")
      .order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) throw error;
    all.push(...(data as PortalDocument[]));
    if (!data || data.length < 1000) return all;
  }
}

export async function fetchCategories(): Promise<DocumentCategory[]> {
  const { data, error } = await supabase.from("document_categories").select("id, name, icon, sort_order").order("sort_order").order("name");
  if (error) throw error;
  return data;
}

const TTL = 60 * 60;
/** Files are private: every read goes through a short-lived signed link (cached per tab). */
export async function signedDocumentUrl(path: string) {
  const key = `doc-sign:${path}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(key) || "null");
    if (c && c.exp > Date.now() + 60_000) return c.url as string;
  } catch { /* ignore */ }
  const { data, error } = await supabase.storage.from(DOCUMENT_BUCKET).createSignedUrl(path, TTL);
  if (error || !data) throw error ?? new Error("Datei konnte nicht geöffnet werden");
  try { sessionStorage.setItem(key, JSON.stringify({ url: data.signedUrl, exp: Date.now() + TTL * 1000 })); } catch { /* ignore */ }
  return data.signedUrl;
}

/** Direct download without opening a new tab. */
export async function downloadDocument(doc: Pick<PortalDocument, "file_path" | "file_name">) {
  const res = await fetch(await signedDocumentUrl(doc.file_path));
  if (!res.ok) throw new Error("Download fehlgeschlagen");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url; a.download = doc.file_name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const safeFileName = (name: string) => name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "_");
