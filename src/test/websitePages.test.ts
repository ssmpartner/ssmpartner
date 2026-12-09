import { describe, it, expect } from "vitest";
import { groupPagesByMenu, moveItem, snippet } from "@/lib/websitePages";

describe("website pages", () => {
  it("groups pages in menu order, rest after", () => {
    const g = groupPagesByMenu(["/karriere", "/"]);
    expect(g[0].pages.map((p) => p.key)).toEqual(["career", "home"]);
    expect(groupPagesByMenu(["/", "/"])[0].pages).toHaveLength(1);
    expect(g[1].pages.some((p) => p.key === "contact")).toBe(true);
  });
  it("moves an item for drag & drop", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
  });
  it("cuts Google snippets at the limit", () => {
    expect(snippet("x".repeat(70), 60)).toHaveLength(60);
    expect(snippet("kurz", 60)).toBe("kurz");
  });
});
