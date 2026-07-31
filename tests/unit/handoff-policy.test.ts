import { describe, expect, it } from "vitest";
import { mergeHandoffDecisions } from "@/features/assistant/handoff-policy";

describe("MotoBot handoff policy", () => {
  it("no permite que el modelo suprima una derivación obligatoria", () => {
    expect(
      mergeHandoffDecisions(
        {
          handoff: true,
          handoffType: "human",
          handoffReason: "El cliente pidió una persona.",
        },
        {
          handoff: false,
          handoffType: "none",
          handoffReason: "",
        },
      ),
    ).toEqual({
      handoff: true,
      handoffType: "human",
      handoffReason: "El cliente pidió una persona.",
    });
  });

  it("permite que el modelo agregue una derivación no detectada por reglas", () => {
    const proposed = {
      handoff: true,
      handoffType: "support" as const,
      handoffReason: "Hace falta revisar el caso.",
    };

    expect(
      mergeHandoffDecisions({ handoff: false, handoffType: "none", handoffReason: "" }, proposed),
    ).toEqual(proposed);
  });
});
