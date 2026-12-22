import { describe, expect, it } from "vitest";
import { excerptOf, isDraft, planPost, postIdFor, publishedAt, uniqueSlugs } from "../../scripts/import-broker-admin-news.mjs";

const file = (name: string, key: string, type: string) => ({ name, key, label: name.slice(37), type, size: 10 });
const files = new Map([
  ["11111111-1111-1111-1111-111111111111-bild.png", file("11111111-1111-1111-1111-111111111111-bild.png", "11111111-1111-1111-1111-111111111111.png", "image/png")],
  ["22222222-2222-2222-2222-222222222222-info.pdf", file("22222222-2222-2222-2222-222222222222-info.pdf", "22222222-2222-2222-2222-222222222222.pdf", "application/pdf")],
]);

describe("Broker-Admin-News: Import-Regeln", () => {
  it("Slug aus Datum und Titel, auch bei gleichen Titeln eindeutig", () => {
    const slugs = uniqueSlugs([{ date: "25.05.2023", title: "Generali Newsletter Q2" }, { date: "25.05.2023", title: "Generali Newsletter Q2" }, { date: "01.02.2024", title: "Café to Talk: Rückblick" }]);
    expect(slugs).toEqual(["2023-05-25-generali-newsletter-q2", "2023-05-25-generali-newsletter-q2-2", "2024-02-01-cafe-to-talk-rueckblick"]);
  });
  it("veröffentlicht um 08:00 Europe/Zurich, in Sommer- und Winterzeit", () => {
    expect(publishedAt("22.07.2025")).toBe("2025-07-22T06:00:00.000Z");
    expect(publishedAt("07.12.2023")).toBe("2023-12-07T07:00:00.000Z");
  });
  it("Kurztext: rund 160 Zeichen reiner Text, leer ohne Text", () => {
    expect(excerptOf('<figure><img src="asset:x.png" alt=""></figure>')).toBeNull();
    expect(excerptOf("<p>Gr&uuml;ezi &amp; hallo</p><p>zusammen</p>")).toBe("Gr&uuml;ezi & hallo zusammen");
    const long = excerptOf(`<p>${"Wort ".repeat(80)}</p>`)!;
    expect(long.length).toBeLessThanOrEqual(161);
    expect(long.endsWith("…")).toBe(true);
  });
  it("die drei Führungs-News werden Entwürfe, alle anderen sind veröffentlicht", () => {
    expect(isDraft({ date: "28.05.2025", title: "SSM Vertrieb: Massnahme zur Zielerreichung" })).toBe(true);
    expect(isDraft({ date: "29.05.2025", title: "SSM Vertrieb: Massnahme zur Zielerreichung" })).toBe(false);
    expect(isDraft({ date: "23.10.2023", title: "SSM Internes: Klarstellung zur Medienberichterstattung" })).toBe(false);
  });
  it("Dateien liegen unter <post_id>/<key>; erstes Bild wird Titelbild; Flags wie verlangt", () => {
    const n = { date: "01.03.2024", title: "Test", html: '<figure><img src="asset:11111111-1111-1111-1111-111111111111-bild.png" alt=""></figure><p>Hallo</p>', attachments: ["22222222-2222-2222-2222-222222222222-info.pdf"] };
    const p = planPost(n, "2024-03-01-test", files, () => true);
    expect(p.id).toBe(postIdFor("2024-03-01-test"));
    expect(p.row.cover_image_path).toBe(`${p.id}/11111111-1111-1111-1111-111111111111.png`);
    expect(p.row.attachments.map((a: any) => [a.kind, a.path])).toEqual([["inline", `${p.id}/11111111-1111-1111-1111-111111111111.png`], ["attachment", `${p.id}/22222222-2222-2222-2222-222222222222.pdf`]]);
    expect(p.row).toMatchObject({ title: "Test", content: n.html, visibility: "all", published: true, is_important: false, is_urgent_banner: false, is_highlight: false, comments_enabled: false, archived_at: null, author_id: null, import_source: "broker-admin" });
  });
  it("fehlende Datei: Beitrag bleibt, toter Anhang und toter Link fallen weg", () => {
    const n = { date: "22.07.2025", title: "Bericht", html: '<p>Siehe <a href="asset:fehlt.pdf" target="_blank" rel="noopener">Bericht</a></p>', attachments: ["fehlt.pdf"] };
    const p = planPost(n, "2025-07-22-bericht", files, () => true);
    expect(p.missing).toEqual(["fehlt.pdf"]);
    expect(p.row.attachments).toEqual([]);
    expect(p.row.content).toBe("<p>Siehe Bericht</p>");
  });
});
