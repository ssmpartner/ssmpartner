import PortalShell from "@/components/portal/PortalShell";
import DocumentBrowser from "@/components/portal/DocumentBrowser";

const PortalDocuments = () => (
  <PortalShell>
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">
      <h1 className="text-2xl font-semibold text-portal-green md:text-3xl">Dokumentenablage</h1>
      <p className="mb-6 mt-1 text-sm text-portal-sage">Alle Unterlagen an einem Ort. Hefte an, was du oft brauchst – es erscheint dann auf deiner Startseite.</p>
      <DocumentBrowser />
    </div>
  </PortalShell>
);
export default PortalDocuments;
