import { describe, it, expect } from "vitest";
import { LEGACY_REDIRECTS, adminPageTitle } from "@/lib/adminRoutes";

const OLD = ["/admin/slider","/admin/heroes","/admin/nav","/admin/content","/admin/team","/admin/visitenkarten","/admin/jobs","/admin/career-videos","/admin/career-faqs","/admin/chat-logs","/admin/chat-knowledge","/admin/starterbrief","/admin/organigramm","/admin/vag45","/admin/inquiries","/admin/analytics","/admin/gsc-monitor","/admin/users","/admin/social-links"];

describe("legacy admin URLs", () => {
  it("every old URL redirects to a new location", () => {
    for (const p of OLD) expect(LEGACY_REDIRECTS[p], p).toMatch(/^\/admin\//);
  });
  it("preselects the right tab", () => {
    expect(LEGACY_REDIRECTS["/admin/career-videos"]).toBe("/admin/karriere?tab=videos");
    expect(LEGACY_REDIRECTS["/admin/slider"]).toBe("/admin/seiten?seite=home&tab=bilder");
    expect(LEGACY_REDIRECTS["/admin/vag45"]).toBe("/admin/seiten?seite=vag45&tab=downloads");
    expect(LEGACY_REDIRECTS["/admin/gsc-monitor"]).toBe("/admin/auswertung?tab=search-console");
  });
  it("titles follow the nav", () => {
    expect(adminPageTitle("/admin/karriere")).toBe("Karriere");
    expect(adminPageTitle("/admin")).toBe("Start");
  });
});
