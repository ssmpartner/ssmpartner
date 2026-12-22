import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import PortalShell, { portalContainer } from "@/components/portal/PortalShell";
import PortalPageHeader from "@/components/portal/PortalPageHeader";
import DocumentBrowser from "@/components/portal/DocumentBrowser";

const PortalDocuments = () => {
  const [params, setParams] = useSearchParams();
  const setQ = (value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set("q", value); else next.delete("q");
    return next;
  }, { replace: true });
  return (
    <PortalShell>
      <PortalPageHeader overline="Dokumentenablage" title="Alle" accent="Dokumente" subtitle="Reglemente, Vorlagen und Formulare an einem Ort. Heft dir an, was du oft brauchst.">
        <div className="relative w-full md:w-[380px]">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-portal-sage" />
          <input type="search" value={params.get("q") ?? ""} onChange={(e) => setQ(e.target.value)} placeholder="Dokument suchen" aria-label="Dokument suchen"
            className="h-12 w-full rounded-[10px] bg-white pl-11 pr-4 text-sm text-portal-green placeholder:text-portal-sage focus:outline-none focus:ring-2 focus:ring-portal-olive" />
        </div>
      </PortalPageHeader>
      <div className={`${portalContainer} py-6 md:py-8`}>
        <DocumentBrowser portal />
      </div>
    </PortalShell>
  );
};
export default PortalDocuments;
