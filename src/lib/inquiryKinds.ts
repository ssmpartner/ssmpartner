// Maps inquiries.source to a Postfach "Art".
export const INQUIRY_KINDS: Record<string, string> = {
  contact: "Kontakt", agency: "Agentur-Anfrage", onlinecheck: "Beratung/Online-Check", application: "Bewerbung", bewerbung: "Bewerbung",
};
export const inquiryKind = (source: string | null | undefined) => (source && INQUIRY_KINDS[source]) || "Sonstiges";
export const INQUIRY_STATUS: { value: string; label: string }[] = [
  { value: "new", label: "Neu" }, { value: "in_progress", label: "In Bearbeitung" }, { value: "done", label: "Erledigt" },
];
export function replyMailto(email: string, name: string, subject?: string | null) {
  const first = (name || "").trim().split(/\s+/)[0] || "";
  const body = `Hallo ${first},\n\ndanke für deine Nachricht …\n\nFreundliche Grüsse\nSSM Partner AG`;
  return `mailto:${email}?subject=${encodeURIComponent("Re: " + (subject || "Deine Anfrage"))}&body=${encodeURIComponent(body)}`;
}
