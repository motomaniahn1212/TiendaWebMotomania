import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "@/proxy";

describe("catalog page proxy", () => {
  it("responde 429 antes del render al superar la cuota local", () => {
    let response = proxy(new NextRequest("https://catalog.example.test/productos?q=casco"));
    for (let requestNumber = 2; requestNumber <= 120; requestNumber += 1) {
      response = proxy(new NextRequest("https://catalog.example.test/productos?q=casco"));
    }
    expect(response.status).toBe(200);

    const blocked = proxy(new NextRequest("https://catalog.example.test/productos?q=otra"));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("cache-control")).toBe("no-store");
    expect(blocked.headers.get("retry-after")).toMatch(/^\d+$/);
  });
});
