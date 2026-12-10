// Single source for the new admin navigation and the legacy-URL redirects.
export type AdminNavItem = { to: string; label: string; icon: string; end?: boolean; badge?: "inquiries" | "gsc" };
export type AdminNavGroup = { title?: string; items: AdminNavItem[] };

export const ADMIN_NAV: AdminNavGroup[] = [
  { items: [
    { to: "/admin", label: "Start", icon: "home", end: true },
    { to: "/admin/postfach", label: "Postfach", icon: "inbox", badge: "inquiries" },
  ] },
  { title: "Website", items: [
    { to: "/admin/seiten", label: "Seiten & Texte", icon: "file" },
    { to: "/admin/agenturen", label: "Agenturen", icon: "building" },
    { to: "/admin/karriere", label: "Karriere", icon: "briefcase" },
    { to: "/admin/ki-chat", label: "KI-Chat & Beratung", icon: "bot" },
  ] },
  { title: "Portal (intern)", items: [
    { to: "/admin/news", label: "News", icon: "news" },
    { to: "/admin/events", label: "Events", icon: "calendar" },
    { to: "/admin/dokumente", label: "Dokumente & Organigramm", icon: "book" },
  ] },
  { title: "Gemeinsam", items: [
    { to: "/admin/personen", label: "Personen", icon: "users" },
    { to: "/admin/mediathek", label: "Mediathek", icon: "folder" },
    { to: "/admin/auswertung", label: "Auswertung", icon: "chart", badge: "gsc" },
  ] },
];
export const ADMIN_SETTINGS_ITEM: AdminNavItem = { to: "/admin/einstellungen", label: "Einstellungen", icon: "settings" };

/** Old URL -> new location (with tab preselected). */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/admin/slider": "/admin/seiten?seite=home&tab=bilder",
  "/admin/heroes": "/admin/seiten?seite=home&tab=bilder",
  "/admin/nav": "/admin/seiten?seite=menue",
  "/admin/content": "/admin/seiten?seite=home&tab=texte",
  "/admin/vag45": "/admin/seiten?seite=vag45&tab=downloads",
  "/admin/social-links": "/admin/settings/social",
  "/admin/agencies": "/admin/agenturen",
  "/admin/team": "/admin/personen?tab=team",
  "/admin/users": "/admin/personen?tab=konten",
  "/admin/visitenkarten": "/admin/personen?tab=visitenkarten",
  "/admin/jobs": "/admin/karriere?tab=stellen",
  "/admin/career-videos": "/admin/karriere?tab=videos",
  "/admin/career-faqs": "/admin/karriere?tab=faq",
  "/admin/chat-knowledge": "/admin/ki-chat?tab=wissen",
  "/admin/chat-logs": "/admin/ki-chat?tab=gespraeche",
  "/admin/onlinecheck": "/admin/ki-chat?tab=onlinecheck",
  "/admin/starterbrief": "/admin/dokumente?tab=starterbrief",
  "/admin/organigramm": "/admin/dokumente?tab=organigramm",
  "/admin/inquiries": "/admin/postfach",
  "/admin/analytics": "/admin/auswertung?tab=besucher",
  "/admin/seo": "/admin/auswertung?tab=seo",
  "/admin/gsc-monitor": "/admin/auswertung?tab=search-console",
  "/admin/media": "/admin/mediathek",
  "/admin/settings": "/admin/einstellungen",
  "/admin/sso": "/admin/personen?tab=konten",
};

const EXTRA_TITLES: Record<string, string> = {
  "/admin/news/neu": "Neue News",
  "/admin/einstellungen": "Einstellungen",
  "/admin/settings/account": "Mein Konto",
  "/admin/settings/trash": "Papierkorb",
  "/admin/settings/smtp": "E-Mail (SMTP)",
  "/admin/entra-sso": "Microsoft SSO",
  "/admin/api-docs": "API-Docs",
  "/admin/docs": "Dokumentation",
  "/admin/chat-widget": "KI-Chat (unten rechts)",
  "/admin/consultation-widget": "Beratungs-Widget",
};

export function adminPageTitle(pathname: string): string {
  if (EXTRA_TITLES[pathname]) return EXTRA_TITLES[pathname];
  const items = ADMIN_NAV.flatMap((g) => g.items);
  const hit = items.filter((i) => !i.end).find((i) => pathname.startsWith(i.to));
  if (hit) return hit.label;
  return pathname === "/admin" ? "Start" : "CMS";
}

export function isNavActive(item: AdminNavItem, pathname: string) {
  return item.end ? pathname === item.to : pathname.startsWith(item.to);
}
