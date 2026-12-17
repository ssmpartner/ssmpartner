import TabHub from "@/components/admin/ui/TabHub";
import StarterbriefPanel from "../portal/StarterbriefPanel";
import OrgChartOverview from "../portal/OrgChartOverview";
import DocumentsPanel from "../portal/DocumentsPanel";
import AdminTeam from "../AdminTeam";
import AdminUsers from "../AdminUsers";
import AdminBusinessCards from "../AdminBusinessCards";
import AdminAnalytics from "../AdminAnalytics";
import AdminSEO from "../AdminSEO";
import AdminGscMonitor from "../AdminGscMonitor";

// Step 1: hubs embed the existing pages; later steps redesign each tab.
export const AdminDokumenteHub = () => (
  <TabHub title="Dokumente & Organigramm" subtitle="Starterbrief, Organigramme und Dokumentenablage fürs Portal" tabs={[
    { value: "starterbrief", label: "Starterbrief", render: () => <StarterbriefPanel /> },
    { value: "organigramm", label: "Organigramm", render: () => <OrgChartOverview /> },
    { value: "dokumentenablage", label: "Dokumentenablage", render: () => <DocumentsPanel /> },
  ]} />
);
export const AdminPersonenHub = () => (
  <TabHub title="Personen" subtitle="Team, Benutzerkonten und Visitenkarten" tabs={[
    { value: "team", label: "Team", render: () => <AdminTeam /> },
    { value: "konten", label: "Benutzer & Konten", render: () => <AdminUsers /> },
    { value: "visitenkarten", label: "Visitenkarten", render: () => <AdminBusinessCards /> },
  ]} />
);
export const AdminAuswertungHub = () => (
  <TabHub title="Auswertung" subtitle="Besucher, SEO und Search Console" tabs={[
    { value: "besucher", label: "Besucher", render: () => <AdminAnalytics /> },
    { value: "seo", label: "SEO pro Seite", render: () => <AdminSEO /> },
    { value: "search-console", label: "Search Console", render: () => <AdminGscMonitor /> },
  ]} />
);
