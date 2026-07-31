import { describe, expect, it } from "vitest";
import { firstSearchParam } from "@/lib/search-params";

describe("firstSearchParam", () => {
  it("normaliza parámetros repetidos sin lanzar", () => {
    expect(firstSearchParam(["cascos", "guantes"])).toBe("cascos");
    expect(firstSearchParam("cascos")).toBe("cascos");
    expect(firstSearchParam(undefined)).toBe("");
    expect(firstSearchParam([])).toBe("");
  });
});
