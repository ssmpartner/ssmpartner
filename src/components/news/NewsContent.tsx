import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye, FileText, Image as ImageIcon } from "lucide-react";
import { canPreview, downloadUrl, listedAttachments, sanitizeNewsHtml, signNewsFiles, type NewsFile } from "@/lib/newsContent";
import { formatSize } from "@/lib/portalDocuments";

const action = "inline-flex h-9 items-center gap-1.5 rounded-[10px] border bg-card px-3 text-sm font-medium text-primary transition-colors hover:border-primary/40";

/** News text, cleaned before display; private images and file links get short-lived signed links. */
export const NewsContent = ({ html, files = [], className, attachments = false }: { html: string | null; files?: NewsFile[]; className?: string; attachments?: boolean }) => {
  const paths = useMemo(() => files.map((f) => f.path), [files]);
  const { data: urls = {}, isError } = useQuery({
    queryKey: ["news-file-urls", paths],
    enabled: paths.length > 0,
    queryFn: () => signNewsFiles(paths),
    staleTime: 4 * 60 * 1000, refetchInterval: 4 * 60 * 1000, gcTime: 5 * 60 * 1000,
  });
  const clean = useMemo(() => sanitizeNewsHtml(html, files, urls), [html, files, urls]);
  const listed = attachments ? listedAttachments(files) : [];

  return (
    <>
      <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />
      {listed.length > 0 && (
        <section className="mb-8" aria-labelledby="news-attachments">
          <h2 id="news-attachments" className="mb-3 text-base font-semibold text-foreground">Anhänge</h2>
          {isError && <p className="mb-2 text-sm text-destructive">Die Anhänge konnten nicht geladen werden. Lade die Seite neu.</p>}
          <ul className="space-y-2">
            {listed.map((f) => {
              const url = urls[f.path];
              const Icon = f.mime_type?.startsWith("image/") ? ImageIcon : FileText;
              return (
                <li key={f.path} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-muted/30 p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{f.label}</span>
                    {f.size ? <span className="block text-xs text-muted-foreground">{formatSize(f.size)}</span> : null}
                  </span>
                  {url && (
                    <span className="flex gap-2">
                      {canPreview(f) && <a href={url} target="_blank" rel="noopener noreferrer" className={action}><Eye size={14} /> Vorschau</a>}
                      <a href={downloadUrl(url, f.label)} className={action}><Download size={14} /> Download</a>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
};
