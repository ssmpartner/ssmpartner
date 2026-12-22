// Personal portal start page: pure rules (greeting, unread news, tasks, app favourites).

export const ROLE_LABELS: Record<string, string> = {
  superadmin: "Superadmin", admin: "Admin", backoffice: "Backoffice", analyst: "Analyst", teamleiter: "Teamleiter",
  controlling: "Controlling", geschaeftsleitung: "Geschäftsleitung", hr: "HR", agency_manager: "Agency Manager",
  vertriebsleiter: "Vertriebsleiter", agenturleiter: "Agenturleiter", finanzcoach: "Finanzcoach", trainee: "Trainee",
  verkaufsleiter: "Verkaufsleiter",
};
export const roleLabel = (role?: string | null) => (role ? ROLE_LABELS[role] ?? role : "");

/** Before 11:00 morning, before 18:00 day, afterwards evening. */
export const greeting = (d: Date) => (d.getHours() < 11 ? "Guten Morgen" : d.getHours() < 18 ? "Guten Tag" : "Guten Abend");

export const longDate = (d: Date) =>
  d.toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const firstName = (displayName?: string | null, email?: string | null) =>
  displayName?.trim().split(/\s+/)[0] || email?.split("@")[0] || "";

export const initials = (displayName?: string | null, email?: string | null) => {
  const parts = (displayName?.trim() || email?.split("@")[0] || "?").split(/[\s.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
};

export type HomeNews = { id: string; title: string; slug: string; is_important?: boolean };
export type HomeEvent = {
  id: string; title: string; start_at: string;
  registration_enabled?: boolean | null; registration_deadline?: string | null;
};

export const unreadNews = <T extends { id: string }>(posts: T[], viewedIds: Set<string>) => posts.filter((p) => !viewedIds.has(p.id));

/** Registration is open while the event is upcoming, registration is enabled and the deadline has not passed. */
export const registrationOpen = (e: HomeEvent, now: Date) =>
  e.registration_enabled !== false && new Date(e.start_at) > now &&
  (!e.registration_deadline || new Date(e.registration_deadline) > now);

export type HomeTask = { id: string; kind: "news" | "event"; title: string; hint: string; to: string; action: string; urgent: boolean };

/** Tasks are derived, never stored: unread important news first, then open event registrations. */
export function buildTasks(input: { posts: HomeNews[]; viewedIds: Set<string>; events: HomeEvent[]; registeredIds: Set<string>; now: Date }): HomeTask[] {
  const news = input.posts.filter((p) => p.is_important && !input.viewedIds.has(p.id)).map((p): HomeTask => ({
    id: `news:${p.id}`, kind: "news", title: p.title, hint: "Wichtige Mitteilung · noch nicht gelesen", to: `/portal/news/${p.slug}`, action: "Öffnen", urgent: true,
  }));
  const events = input.events.filter((e) => registrationOpen(e, input.now) && !input.registeredIds.has(e.id)).map((e): HomeTask => ({
    id: `event:${e.id}`, kind: "event", title: e.title,
    hint: e.registration_deadline
      ? `Anmeldeschluss ${new Date(e.registration_deadline).toLocaleDateString("de-CH", { day: "2-digit", month: "2-digit", year: "numeric" })}`
      : `Anmeldung offen · ${new Date(e.start_at).toLocaleDateString("de-CH")}`,
    to: "/portal/events", action: "Anmelden", urgent: false,
  }));
  return [...news, ...events];
}

export type AppFavorite = { app_key: string; sort_order: number };

/** Without favourites every app is shown; with favourites only those, in the saved order. */
export function orderApps<T extends { key: string }>(apps: T[], favorites: AppFavorite[]): T[] {
  const picked = [...favorites].sort((a, b) => a.sort_order - b.sort_order)
    .map((f) => apps.find((a) => a.key === f.app_key)).filter(Boolean) as T[];
  return picked.length ? picked : apps;
}
