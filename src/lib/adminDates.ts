// German (CH) date helpers for the admin CMS.
export function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend";
}
export function longDate(d = new Date()) {
  return d.toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
export function relativeTime(iso: string, now = new Date()) {
  const min = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const h = Math.round(min / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = Math.round(h / 24);
  if (d < 30) return d === 1 ? "vor 1 Tag" : `vor ${d} Tagen`;
  return new Date(iso).toLocaleDateString("de-CH");
}
/** Percentage change vs previous period; null when there is no basis. */
export function changePct(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}
