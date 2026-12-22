import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { listedAttachments, monthRange, sanitizeNewsHtml, searchFilter, type NewsFile } from "@/lib/newsContent";

const files: NewsFile[] = [
  { path: "p1/a.png", label: "bild (1).png", mime_type: "image/png", size: 1, name: "a-bild (1).png", kind: "inline" },
  { path: "p1/b.pdf", label: "info.pdf", mime_type: "application/pdf", size: 1, name: "b-info.pdf", kind: "attachment" },
];
const urls = { "p1/a.png": "https://files.example/sign/a.png?token=t&x=1", "p1/b.pdf": "https://files.example/sign/b.pdf?token=u" };

describe("News-Text säubern", () => {
  it("entfernt Skripte, Event-Handler, Styles und iframes", () => {
    const out = sanitizeNewsHtml('<p onclick="x()" style="color:red">Hallo<script>alert(1)</script></p><iframe src="https://x.example"></iframe><a href="javascript:alert(1)">klick</a>');
    expect(out).toBe("<p>Hallo</p><a>klick</a>");
  });
  it("lässt aus, was der bestehende Editor erzeugt, unverändert", () => {
    const html = '<h2>Titel</h2><p><strong>fett</strong> <em>kursiv</em> <a target="_blank" rel="noopener noreferrer" class="text-primary underline" href="https://ssmpartner.ch">Link</a></p><ul><li><p>Punkt</p></li></ul><blockquote><p>Zitat</p></blockquote><img class="rounded-xl my-3 max-w-full" src="https://cdn.example/x.png" loading="lazy">';
    document.body.innerHTML = sanitizeNewsHtml(html);
    expect(document.body.querySelector("a")?.getAttribute("href")).toBe("https://ssmpartner.ch");
    expect(document.body.querySelector("img")?.getAttribute("src")).toBe("https://cdn.example/x.png");
    expect(document.body.querySelectorAll("h2, strong, em, ul li p, blockquote").length).toBe(5);
    expect(sanitizeNewsHtml("Nur Text ohne Tags")).toBe("Nur Text ohne Tags");
  });
  it("löst asset:-Verweise über signierte Links auf", () => {
    const html = '<figure><img src="asset:a-bild%20(1).png" alt=""></figure><p><a href="asset:b-info.pdf" target="_blank" rel="noopener">PDF</a></p>';
    document.body.innerHTML = sanitizeNewsHtml(html, files, urls);
    expect(document.body.querySelector("img")?.getAttribute("src")).toBe(urls["p1/a.png"]);
    expect(document.body.querySelector("a")?.getAttribute("href")).toBe(urls["p1/b.pdf"]);
  });
  it("ohne signierten Link bleibt kein asset:-Verweis und kein leeres Bild stehen", () => {
    const out = sanitizeNewsHtml('<figure><img src="asset:a-bild%20(1).png" alt=""></figure><p><a href="asset:b-info.pdf">PDF</a></p>', files, {});
    expect(out).not.toContain("asset:");
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<figure");
    expect(out).toContain("PDF");
  });
});

describe("News-Archiv", () => {
  it("unter «Anhänge» stehen nur Anhänge, keine Bilder aus dem Text", () => {
    expect(listedAttachments(files).map((f) => f.label)).toEqual(["info.pdf"]);
  });
  it("Monatsfilter umfasst genau einen Monat", () => {
    const r = monthRange("2023-12")!;
    expect(new Date(r.from).getTime()).toBe(new Date(2023, 11, 1).getTime());
    expect(new Date(r.to).getTime()).toBe(new Date(2024, 0, 1).getTime());
    expect(monthRange("2023-13")).toBeNull();
    expect(monthRange("")).toBeNull();
  });
  it("Suche durchsucht Titel und Kurztext in der Datenbank", () => {
    expect(searchFilter("  Visana 100% ")).toBe('title.ilike."%Visana 100%",excerpt.ilike."%Visana 100%"');
    expect(searchFilter('"')).toBeNull();
  });
});
