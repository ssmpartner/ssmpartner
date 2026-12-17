import { BookOpen, Building2, CalendarDays, ClipboardList, FileText, Folder, Gavel, GraduationCap, LayoutGrid, LayoutTemplate, Shield, Users, type LucideIcon } from "lucide-react";

/** Icon keys stored in document_categories.icon. */
export const CATEGORY_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  folder: { icon: Folder, label: "Ordner" },
  clipboard: { icon: ClipboardList, label: "Protokoll" },
  graduation: { icon: GraduationCap, label: "Academy" },
  template: { icon: LayoutTemplate, label: "Vorlage" },
  gavel: { icon: Gavel, label: "Reglement" },
  calendar: { icon: CalendarDays, label: "Kalender" },
  shield: { icon: Shield, label: "Versicherung" },
  building: { icon: Building2, label: "Agentur" },
  users: { icon: Users, label: "Team" },
  book: { icon: BookOpen, label: "Handbuch" },
  file: { icon: FileText, label: "Dokument" },
};
export const categoryIcon = (key?: string | null): LucideIcon => CATEGORY_ICONS[key ?? ""]?.icon ?? Folder;
export const AllIcon = LayoutGrid;
