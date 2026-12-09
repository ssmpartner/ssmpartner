import TabHub from "@/components/admin/ui/TabHub";
import AdminContent from "../AdminContent";
import AdminHeroes from "../AdminHeroes";
import AdminSlider from "../AdminSlider";
import AdminNav from "../AdminNav";
import AdminVag45 from "../AdminVag45";
import AdminSocialLinks from "../AdminSocialLinks";
import AdminJobs from "../AdminJobs";
import AdminCareerVideos from "../AdminCareerVideos";
import AdminCareerFaqs from "../AdminCareerFaqs";
import AdminChatKnowledge from "../AdminChatKnowledge";
import AdminChatLogs from "../AdminChatLogs";
import AdminOnlineCheck from "../AdminOnlineCheck";
import AdminStarterbrief from "../AdminStarterbrief";
import AdminOrgChart from "../AdminOrgChart";
import AdminTeam from "../AdminTeam";
import AdminUsers from "../AdminUsers";
import AdminBusinessCards from "../AdminBusinessCards";
import AdminAnalytics from "../AdminAnalytics";
import AdminSEO from "../AdminSEO";
import AdminGscMonitor from "../AdminGscMonitor";

// Step 1: hubs embed the existing pages; later steps redesign each tab.
export const AdminSeitenHub = () => (
  <TabHub title="Seiten & Texte" subtitle="Texte, Bilder und Menü der Website" tabs={[
    { value: "texte", label: "Seitentexte", render: () => <AdminContent /> },
    { value: "hero", label: "Hero-Bilder", render: () => <AdminHeroes /> },
    { value: "slider", label: "Slider", render: () => <AdminSlider /> },
    { value: "menue", label: "Menüpunkte", render: () => <AdminNav /> },
    { value: "vag45", label: "VAG 45", render: () => <AdminVag45 /> },
    { value: "social", label: "Social Links", render: () => <AdminSocialLinks /> },
  ]} />
);
export const AdminKarriereHub = () => (
  <TabHub title="Karriere" subtitle="Offene Stellen, Videos und FAQ der Karriereseite" tabs={[
    { value: "stellen", label: "Stellen", render: () => <AdminJobs /> },
    { value: "videos", label: "Videos", render: () => <AdminCareerVideos /> },
    { value: "faq", label: "FAQ", render: () => <AdminCareerFaqs /> },
  ]} />
);
export const AdminKiChatHub = () => (
  <TabHub title="KI-Chat & Beratung" subtitle="Wissen, Gespräche und Online-Check" tabs={[
    { value: "wissen", label: "Wissen", render: () => <AdminChatKnowledge /> },
    { value: "gespraeche", label: "Gespräche", render: () => <AdminChatLogs /> },
    { value: "onlinecheck", label: "Online-Check", render: () => <AdminOnlineCheck /> },
  ]} />
);
export const AdminDokumenteHub = () => (
  <TabHub title="Dokumente & Organigramm" subtitle="Starterbrief und Organigramme fürs Portal" tabs={[
    { value: "starterbrief", label: "Starterbrief", render: () => <AdminStarterbrief /> },
    { value: "organigramm", label: "Organigramm", render: () => <AdminOrgChart /> },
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
