// Website pages as the CMS knows them: content page key, public route, hero image keys.
export type WebsitePage = { key: string; label: string; route: string; heroes: { key: string; label: string }[] };

export const WEBSITE_PAGES: WebsitePage[] = [
  { key: "home", label: "Startseite", route: "/", heroes: [
    { key: "home_who_1", label: "Wer wir sind – Bild 1" }, { key: "home_who_2", label: "Wer wir sind – Bild 2" },
    { key: "home_career", label: "Karriere-Bild" }, { key: "home_trust_bg", label: "Vertrauen – Hintergrund" },
    { key: "home_quickstart_1", label: "Quickstart – Karte 1" }, { key: "home_quickstart_2", label: "Quickstart – Karte 2" },
  ] },
  { key: "about", label: "Über uns", route: "/ueber-uns", heroes: [
    { key: "about", label: "Titelbild" }, { key: "about-intro", label: "Intro-Bild" },
  ] },
  { key: "agencies", label: "Agenturen", route: "/agenturen", heroes: [
    { key: "team", label: "Titelbild" },
    ...[1, 2, 3, 4, 5].map((n) => ({ key: `hq-${n}`, label: n === 1 ? "HQ-Galerie – Hauptbild" : `HQ-Galerie – Bild ${n}` })),
  ] },
  { key: "career", label: "Karriere", route: "/karriere", heroes: [
    { key: "career", label: "Titelbild" }, { key: "career-process", label: "Ihr Weg zu uns" },
    { key: "career-divider-1", label: "Bild-Trenner 1" }, { key: "career-divider-2", label: "Bild-Trenner 2" },
  ] },
  { key: "vag45", label: "VAG 45", route: "/vag45", heroes: [{ key: "vag45", label: "Titelbild" }] },
  { key: "contact", label: "Kontakt", route: "/kontakt", heroes: [{ key: "contact", label: "Titelbild" }] },
  { key: "legal", label: "Rechtliches", route: "/rechtliches", heroes: [{ key: "legal", label: "Titelbild" }] },
  { key: "onlinecheck", label: "Online-Check", route: "/onlinecheck", heroes: [{ key: "onlinecheck", label: "Titelbild" }] },
];

/** Groups pages like the website menu: pages linked in the menu first (menu order), then the rest. */
export function groupPagesByMenu(menuUrls: string[]) {
  const inMenu = [...new Set(menuUrls)].map((u) => WEBSITE_PAGES.find((p) => p.route === u)).filter(Boolean) as WebsitePage[];
  const rest = WEBSITE_PAGES.filter((p) => !inMenu.includes(p));
  return [{ title: "Im Menü", pages: inMenu }, { title: "Weitere Seiten", pages: rest }].filter((g) => g.pages.length);
}

export const SEO_LIMITS = { title: 60, description: 160 };
/** Text Google shows: cut at the limit with an ellipsis. */
export function snippet(text: string, max: number) {
  const t = (text ?? "").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

/** Returns a new array with the item moved (used by every drag & drop list). */
export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}
