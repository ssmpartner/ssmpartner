// When an open position shows on the website: active and inside its optional publish window.
export type JobWindow = { active: boolean; publish_from?: string | null; publish_until?: string | null };
export type JobStatus = "published" | "scheduled" | "expired" | "inactive";

export function jobStatus(j: JobWindow, now = new Date()): JobStatus {
  if (!j.active) return "inactive";
  if (j.publish_from && new Date(j.publish_from) > now) return "scheduled";
  if (j.publish_until && new Date(j.publish_until) < now) return "expired";
  return "published";
}
export const jobIsLive = (j: JobWindow, now = new Date()) => jobStatus(j, now) === "published";
export const JOB_STATUS_LABEL: Record<JobStatus, string> = { published: "Veröffentlicht", scheduled: "Geplant", expired: "Abgelaufen", inactive: "Inaktiv" };
/** Descriptions saved by the rich-text editor are HTML; older ones are plain text. */
export const isHtml = (s?: string | null) => !!s && /^\s*<(p|h\d|ul|ol|div|strong|em|br)[\s>/]/i.test(s);
