import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/lib/json-ld";

describe("serializeJsonLd", () => {
  it("impide cerrar la etiqueta script desde datos sincronizados", () => {
    const serialized = serializeJsonLd({
      name: '</script><script>alert("xss")</script>',
      description: "A&B > C",
    });

    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(JSON.parse(serialized)).toEqual({
      name: '</script><script>alert("xss")</script>',
      description: "A&B > C",
    });
  });

  it("escapa separadores Unicode problemáticos dentro de scripts", () => {
    const serialized = serializeJsonLd({ text: "uno\u2028dos\u2029tres" });

    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
    expect(JSON.parse(serialized)).toEqual({ text: "uno\u2028dos\u2029tres" });
  });
});
