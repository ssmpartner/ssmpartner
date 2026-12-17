import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { usePageViewTracker } from "@/hooks/usePageViewTracker";
import SeoHead from "@/components/SeoHead";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminLayout from "@/components/AdminLayout";
import Index from "./pages/Index";
import About from "./pages/About";
import Agencies from "./pages/Agencies";
import AgencyDetail from "./pages/AgencyDetail";
import Career from "./pages/Career";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Portal from "./pages/Portal";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminSlider from "./pages/admin/AdminSlider";
import AdminContent from "./pages/admin/AdminContent";
import AdminTeam from "./pages/admin/AdminTeam";
import AdminBusinessCards from "./pages/admin/AdminBusinessCards";
import AdminAgencies from "./pages/admin/AdminAgencies";
import AdminJobs from "./pages/admin/AdminJobs";
import AdminStarterbrief from "./pages/admin/AdminStarterbrief";
import PortalStarterbrief from "./pages/portal/PortalStarterbrief";
import PortalOrgChart from "./pages/portal/PortalOrgChart";
import PortalDocuments from "./pages/portal/PortalDocuments";
import AdminOrgChart from "./pages/admin/AdminOrgChart";
import AdminNav from "./pages/admin/AdminNav";
import AdminHeroes from "./pages/admin/AdminHeroes";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminAccountSettings from "./pages/admin/AdminAccountSettings";
import AdminTrash from "./pages/admin/AdminTrash";
import AdminApiDocs from "./pages/admin/AdminApiDocs";
import AdminDocs from "./pages/admin/AdminDocs";
import AdminCareerVideos from "./pages/admin/AdminCareerVideos";
import AdminCareerFaqs from "./pages/admin/AdminCareerFaqs";
import AdminMediaLibrary from "./pages/admin/AdminMediaLibrary";
import AdminChatKnowledge from "./pages/admin/AdminChatKnowledge";
import AdminChatLogs from "./pages/admin/AdminChatLogs";
import AdminVag45 from "./pages/admin/AdminVag45";
import AdminOnlineCheck from "./pages/admin/AdminOnlineCheck";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSocialLinks from "./pages/admin/AdminSocialLinks";
import AdminChatWidget from "./pages/admin/AdminChatWidget";
import AdminConsultationWidget from "./pages/admin/AdminConsultationWidget";
import AdminSmtp from "./pages/admin/AdminSmtp";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminSEO from "./pages/admin/AdminSEO";
import AdminGscMonitor from "./pages/admin/AdminGscMonitor";
import AdminEntraSso from "./pages/admin/AdminEntraSso";
import { Navigate } from "react-router-dom";
import AdminNewsList from "./pages/admin/portal/AdminNewsList";
import AdminNewsEditor from "./pages/admin/portal/AdminNewsEditor";
import AdminEventsPage from "./pages/admin/portal/AdminEventsPage";
import OrgChartEditor from "./pages/admin/portal/OrgChartEditor";
import AdminPostfach from "./pages/admin/AdminPostfach";
import AdminSeitenPage from "./pages/admin/website/AdminSeitenPage";
import AdminAgenturenPage from "./pages/admin/website/AdminAgenturenPage";
import AdminKarrierePage from "./pages/admin/website/AdminKarrierePage";
import AdminKiChatPage from "./pages/admin/website/AdminKiChatPage";
import { AdminDokumenteHub, AdminPersonenHub, AdminAuswertungHub } from "./pages/admin/hubs/AdminHubs";
import { LEGACY_REDIRECTS } from "./lib/adminRoutes";
import PortalNews from "./pages/portal/PortalNews";
import PortalNewsDetail from "./pages/portal/PortalNewsDetail";
import PortalEvents from "./pages/portal/PortalEvents";
import WebsiteWidgets from "@/components/WebsiteWidgets";
import Vag45 from "./pages/Vag45";
import Legal from "./pages/Legal";
import OnlineCheck from "./pages/OnlineCheck";
import NotFound from "./pages/NotFound";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const AnalyticsTracker = () => {
  usePageViewTracker();
  return null;
};

// Cache CMS reads so each visitor doesn't re-query the database on every navigation/focus.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000, refetchOnWindowFocus: false, retry: 2, retryDelay: (n) => Math.min(1000 * 2 ** n, 8000) } },
});

const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navbar />
    {children}
    <Footer />
    <WebsiteWidgets />
  </>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LanguageProvider>
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <AnalyticsTracker />
          <SeoHead />
          <Routes>
            {/* Public pages */}
            <Route path="/" element={<PublicLayout><Index /></PublicLayout>} />
            <Route path="/ueber-uns" element={<PublicLayout><About /></PublicLayout>} />
            <Route path="/agenturen" element={<PublicLayout><Agencies /></PublicLayout>} />
            <Route path="/agenturen/:slug" element={<PublicLayout><AgencyDetail /></PublicLayout>} />
            <Route path="/karriere" element={<PublicLayout><Career /></PublicLayout>} />
            <Route path="/kontakt" element={<PublicLayout><Contact /></PublicLayout>} />
            <Route path="/rechtliches" element={<PublicLayout><Legal /></PublicLayout>} />
            <Route path="/vag45" element={<PublicLayout><Vag45 /></PublicLayout>} />
            <Route path="/onlinecheck" element={<PublicLayout><OnlineCheck /></PublicLayout>} />

            {/* Auth */}
            <Route path="/login" element={<Login />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/portal/news" element={<PortalNews />} />
            <Route path="/portal/news/:slug" element={<PortalNewsDetail />} />
            <Route path="/portal/events" element={<PortalEvents />} />
            <Route path="/portal/starterbrief" element={<PortalStarterbrief />} />
            <Route path="/portal/organigramm" element={<PortalOrgChart />} />
            <Route path="/portal/dokumente" element={<PortalDocuments />} />

            {/* Admin CMS */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/postfach" element={<AdminPostfach />} />
                <Route path="/admin/seiten" element={<AdminSeitenPage />} />
                <Route path="/admin/agenturen" element={<AdminAgenturenPage />} />
                <Route path="/admin/karriere" element={<AdminKarrierePage />} />
                <Route path="/admin/ki-chat" element={<AdminKiChatPage />} />
                <Route path="/admin/news" element={<AdminNewsList />} />
                <Route path="/admin/news/:id" element={<AdminNewsEditor />} />
                <Route path="/admin/events" element={<AdminEventsPage />} />
                <Route path="/admin/dokumente" element={<AdminDokumenteHub />} />
                <Route path="/admin/dokumente/organigramm/:id" element={<OrgChartEditor />} />
                <Route path="/admin/personen" element={<AdminPersonenHub />} />
                <Route path="/admin/mediathek" element={<AdminMediaLibrary />} />
                <Route path="/admin/auswertung" element={<AdminAuswertungHub />} />
                <Route path="/admin/einstellungen" element={<AdminSettings />} />
                <Route path="/admin/settings/account" element={<AdminAccountSettings />} />
                <Route path="/admin/settings/trash" element={<AdminTrash />} />
                <Route path="/admin/settings/smtp" element={<AdminSmtp />} />
                <Route path="/admin/settings/social" element={<AdminSocialLinks />} />
                <Route path="/admin/api-docs" element={<AdminApiDocs />} />
                <Route path="/admin/docs" element={<AdminDocs />} />
                <Route path="/admin/entra-sso" element={<AdminEntraSso />} />
                <Route path="/admin/chat-widget" element={<AdminChatWidget />} />
                <Route path="/admin/consultation-widget" element={<AdminConsultationWidget />} />
                {Object.entries(LEGACY_REDIRECTS).map(([from, to]) => (
                  <Route key={from} path={from} element={<Navigate to={to} replace />} />
                ))}
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
