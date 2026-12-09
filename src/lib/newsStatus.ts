import type { ContentStatus } from "@/components/admin/ui/StatusChip";

/** One rule for the admin list and the editor; mirrors can_view_news() in the database. */
export function newsStatus(p: { published: boolean; published_at: string | null; archived_at?: string | null }, now = new Date()): ContentStatus {
  if (p.archived_at) return "archived";
  if (!p.published) return "draft";
  if (p.published_at && new Date(p.published_at) > now) return "scheduled";
  return "published";
}

export const VISIBILITY_LABEL: Record<string, string> = { all: "Alle", roles: "Pro Rolle", agencies: "Pro Agentur", mixed: "Rollen & Agenturen" };

export function importanceLabel(p: { is_important: boolean; is_urgent_banner: boolean; is_highlight: boolean }) {
  const out: string[] = [];
  if (p.is_important) out.push("Lesebestätigung");
  if (p.is_urgent_banner) out.push("Banner");
  if (p.is_highlight) out.push("Highlight");
  return out.length ? out.join(", ") : "Normal";
}
