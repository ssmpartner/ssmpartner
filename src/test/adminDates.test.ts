import { describe, it, expect } from "vitest";
import { greeting, changePct, relativeTime } from "@/lib/adminDates";
const at = (h: number) => new Date(2026, 11, 9, h, 0);
describe("admin start helpers", () => {
  it("greets by time of day", () => {
    expect(greeting(at(8))).toBe("Guten Morgen");
    expect(greeting(at(14))).toBe("Guten Tag");
    expect(greeting(at(20))).toBe("Guten Abend");
  });
  it("change vs previous week", () => {
    expect(changePct(120, 100)).toBe(20);
    expect(changePct(80, 100)).toBe(-20);
    expect(changePct(5, 0)).toBeNull();
  });
  it("relative time", () => {
    expect(relativeTime(new Date(at(12).getTime() - 2 * 3600e3).toISOString(), at(12))).toBe("vor 2 Std.");
  });
});
import { replyMailto, inquiryKind } from "@/lib/inquiryKinds";
describe("postfach helpers", () => {
  it("reply uses first name in Du-Form", () => {
    expect(decodeURIComponent(replyMailto("a@b.ch", "Anna Muster", "Termin"))).toContain("Hallo Anna,\n\ndanke für deine Nachricht");
  });
  it("kind fallback", () => { expect(inquiryKind("xyz")).toBe("Sonstiges"); expect(inquiryKind("onlinecheck")).toBe("Beratung/Online-Check"); });
});
