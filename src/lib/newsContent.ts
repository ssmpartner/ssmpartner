import DOMPurify from "dompurify";
import { supabase } from "@/integrations/supabase/client";

/** News files are internal: private bucket, path <post_id>/<key>, read only through short-lived signed links. */
export const NEWS_BUCKET = "news-files";
export const NEWS_FILE_TTL = 10 * 60;
export const NEWS_COVER_TTL = 60 * 60;

export type NewsFile = {
  path: string; label: string; mime_type: string | null; size: number | null;
  /** Original file name, referenced in the content as asset:<encodeURIComponent(name)>. */
  name?: string;
  /** "attachment" is listed under the text, "inline" only appears inside the text. */
  kind?: "attachment" | "inline";
};

export const newsFiles = (v: unknown): NewsFile[] =>
  Array.isArray(v) ? (v.filter((f) => f && typeof f.path === "string") as NewsFile[]) : [];
export const listedAttachments = (files: NewsFile[]) => files.filter((f) => f.kind !== "inline");
export const canPreview = (f: Pick<NewsFile, "mime_type">) => f.mime_type === "application/pdf" || !!f.mime_type?.startsWith("image/");
export const downloadUrl = (signedUrl: string, fileName: string) => `${signedUrl}${signedUrl.includes("?") ? "&" : "?"}download=${encodeURIComponent(fileName)}`;

/** Signs several files in one request; files the user may not read are simply missing in the result. */
export async function signNewsFiles(paths: string[], ttl = NEWS_FILE_TTL): Promise<Record<string, string>> {
  const unique = [...new Set(paths)];
  if (!unique.length) return {};
  const { data, error } = await supabase.storage.from(NEWS_BUCKET).createSignedUrls(unique, ttl);
  if (error) throw error;
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
}

// Everything the news editor and the imported news use; scripts, styles, forms, iframes and event handlers are dropped.
const ALLOWED_TAGS = ["p", "br", "strong", "b", "em", "i", "u", "s", "strike", "del", "mark", "sub", "sup", "a", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "figure", "figcaption", "img", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "hr", "code", "pre", "span", "div"];
const ALLOWED_ATTR = ["href", "src", "alt", "title", "target", "rel", "class", "colspan", "rowspan", "width", "height", "start"];
const ASSET = "asset:";

/**
 * Cleans news html with an allowlist. References to private files (asset:<name>) are replaced by the signed link
 * of that file; while a link is unknown the image is left out and the link text stays without a target.
 */
export function sanitizeNewsHtml(html: string | null | undefined, files: NewsFile[] = [], urlByPath: Record<string, string> = {}): string {
  if (!html) return "";
  const byName = new Map(files.filter((f) => f.name).map((f) => [f.name as string, urlByPath[f.path]]));
  DOMPurify.addHook("uponSanitizeAttribute", (_node, data) => {
    if ((data.attrName !== "src" && data.attrName !== "href") || !data.attrValue.startsWith(ASSET)) return;
    let name = data.attrValue.slice(ASSET.length);
    try { name = decodeURIComponent(name); } catch { /* keep as is */ }
    const url = byName.get(name);
    if (url) data.attrValue = url; else data.keepAttr = false;
  });
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.nodeName === "IMG") {
      if (!node.getAttribute("src")) {
        const parent = node.parentNode as Element | null;
        node.remove();
        if (parent?.nodeName === "FIGURE" && !parent.querySelector("img") && !parent.textContent?.trim()) parent.remove();
      } else node.setAttribute("loading", "lazy");
    }
    if (node.nodeName === "A" && node.getAttribute("target")) node.setAttribute("rel", "noopener noreferrer");
  });
  try {
    return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR, ALLOW_DATA_ATTR: false });
  } finally {
    DOMPurify.removeAllHooks();
  }
}

/** First and first-excluded instant of a month given as YYYY-MM. */
export function monthRange(ym: string): { from: string; to: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!m || +m[2] < 1 || +m[2] > 12) return null;
  return { from: new Date(+m[1], +m[2] - 1, 1).toISOString(), to: new Date(+m[1], +m[2], 1).toISOString() };
}

/** Search in title and excerpt, as a filter the database runs over the whole archive. */
export function searchFilter(q: string): string | null {
  const s = q.replace(/["\\%]/g, " ").replace(/\s+/g, " ").trim();
  return s ? `title.ilike."%${s}%",excerpt.ilike."%${s}%"` : null;
}
