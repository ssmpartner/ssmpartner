import { describe, it, expect } from "vitest";
import { jobStatus, jobIsLive, isHtml } from "@/lib/jobStatus";

const now = new Date("2026-12-09T12:00:00Z");
describe("job publish window", () => {
  it("inactive positions never show", () => expect(jobIsLive({ active: false }, now)).toBe(false));
  it("active without dates shows", () => expect(jobStatus({ active: true }, now)).toBe("published"));
  it("before 'von' it is scheduled", () => expect(jobStatus({ active: true, publish_from: "2026-12-10T00:00:00Z" }, now)).toBe("scheduled"));
  it("after 'bis' it is expired", () => expect(jobStatus({ active: true, publish_until: "2026-12-08T00:00:00Z" }, now)).toBe("expired"));
  it("inside the window it shows", () => expect(jobIsLive({ active: true, publish_from: "2026-12-01T00:00:00Z", publish_until: "2026-12-31T00:00:00Z" }, now)).toBe(true));
  it("detects rich-text descriptions", () => { expect(isHtml("<p>Hallo</p>")).toBe(true); expect(isHtml("Hallo\nWelt")).toBe(false); });
});
