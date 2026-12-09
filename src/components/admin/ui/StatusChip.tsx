export type ContentStatus = "published" | "draft" | "scheduled" | "archived";
const MAP: Record<ContentStatus, { label: string; cls: string }> = {
  published: { label: "Veröffentlicht", cls: "bg-[#D4E5DC] text-[#4F7A5F]" },
  draft: { label: "Entwurf", cls: "bg-[#EEEFE7] text-[#6A7C76]" },
  scheduled: { label: "Geplant", cls: "bg-[#B3B69C]/30 text-[#324642]" },
  archived: { label: "Archiviert", cls: "bg-[#E3E4DA] text-[#8A938E]" },
};
const StatusChip = ({ status, label }: { status: ContentStatus; label?: string }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${MAP[status].cls}`}>{label ?? MAP[status].label}</span>
);
export default StatusChip;
