import { describe, expect, it } from "vitest";
import { buildTasks, greeting, orderApps, registrationOpen, unreadNews } from "@/lib/portalHome";
import { filterDocuments, sortDocuments } from "@/lib/portalDocuments";

const at = (h: number) => new Date(2026, 11, 17, h, 0);
const now = new Date("2026-12-17T10:00:00Z");

describe("Begrüssung nach Tageszeit", () => {
  it("Morgen, Tag, Abend", () => {
    expect(greeting(at(7))).toBe("Guten Morgen");
    expect(greeting(at(13))).toBe("Guten Tag");
    expect(greeting(at(20))).toBe("Guten Abend");
  });
});

describe("Aufgaben", () => {
  const posts = [
    { id: "a", title: "Wichtig ungelesen", slug: "a", is_important: true },
    { id: "b", title: "Wichtig gelesen", slug: "b", is_important: true },
    { id: "c", title: "Normal ungelesen", slug: "c", is_important: false },
  ];
  const events = [
    { id: "e1", title: "Offen", start_at: "2027-01-10T08:00:00Z", registration_enabled: true, registration_deadline: null },
    { id: "e2", title: "Schon angemeldet", start_at: "2027-01-11T08:00:00Z", registration_enabled: true, registration_deadline: null },
    { id: "e3", title: "Frist vorbei", start_at: "2027-01-12T08:00:00Z", registration_enabled: true, registration_deadline: "2026-12-01T00:00:00Z" },
    { id: "e4", title: "Ohne Anmeldung", start_at: "2027-01-13T08:00:00Z", registration_enabled: false, registration_deadline: null },
  ];
  it("zeigt ungelesene wichtige News rot und offene Anmeldungen", () => {
    const tasks = buildTasks({ posts, viewedIds: new Set(["b"]), events, registeredIds: new Set(["e2"]), now });
    expect(tasks.map((t) => t.id)).toEqual(["news:a", "event:e1"]);
    expect(tasks[0]).toMatchObject({ urgent: true, action: "Öffnen", to: "/portal/news/a" });
    expect(tasks[1]).toMatchObject({ urgent: false, action: "Anmelden" });
  });
  it("Anmeldung ist nach der Frist oder nach Beginn geschlossen", () => {
    expect(registrationOpen(events[2], now)).toBe(false);
    expect(registrationOpen({ id: "x", title: "", start_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
  });
  it("ungelesen = nicht in den eigenen Aufrufen", () => {
    expect(unreadNews(posts, new Set(["b"])).map((p) => p.id)).toEqual(["a", "c"]);
  });
});

describe("Meine Apps", () => {
  const apps = [{ key: "a" }, { key: "b" }, { key: "c" }];
  it("ohne Favoriten alle Apps", () => expect(orderApps(apps, [])).toEqual(apps));
  it("mit Favoriten nur diese, in gespeicherter Reihenfolge", () => {
    expect(orderApps(apps, [{ app_key: "c", sort_order: 0 }, { app_key: "a", sort_order: 1 }]).map((a) => a.key)).toEqual(["c", "a"]);
  });
});

describe("Dokumentenablage", () => {
  const docs = [
    { title: "Beta", file_name: "beta.pdf", category_id: "k1", created_at: "2026-01-02" },
    { title: "alpha", file_name: "x.docx", category_id: "k2", created_at: "2026-03-01" },
  ];
  it("filtert nach Kategorie und Suche", () => {
    expect(filterDocuments(docs, { categoryId: "k1" }).map((d) => d.title)).toEqual(["Beta"]);
    expect(filterDocuments(docs, { q: "DOCX" }).map((d) => d.title)).toEqual(["alpha"]);
  });
  it("sortiert nach Name und Datum", () => {
    expect(sortDocuments(docs, "name").map((d) => d.title)).toEqual(["alpha", "Beta"]);
    expect(sortDocuments(docs, "-datum").map((d) => d.title)).toEqual(["alpha", "Beta"]);
    expect(sortDocuments(docs, "datum").map((d) => d.title)).toEqual(["Beta", "alpha"]);
  });
});
