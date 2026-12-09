import { describe, it, expect } from "vitest";
import { newsStatus } from "@/lib/newsStatus";

const now = new Date("2026-12-09T12:00:00Z");
describe("newsStatus", () => {
  it("unpublished is a draft", () => expect(newsStatus({ published: false, published_at: null }, now)).toBe("draft"));
  it("published with a future date is scheduled", () => expect(newsStatus({ published: true, published_at: "2026-12-10T08:00:00Z" }, now)).toBe("scheduled"));
  it("published in the past is published", () => expect(newsStatus({ published: true, published_at: "2026-12-01T08:00:00Z" }, now)).toBe("published"));
  it("archived wins over published", () => expect(newsStatus({ published: true, published_at: "2026-12-01T08:00:00Z", archived_at: "2026-12-05T00:00:00Z" }, now)).toBe("archived"));
});
