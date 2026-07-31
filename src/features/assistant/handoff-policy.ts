import type { AssistantHandoffType } from "./assistant-contract";

export type HandoffDecision = {
  handoff: boolean;
  handoffType: AssistantHandoffType;
  handoffReason: string;
};

/**
 * Una regla determinista de seguridad siempre prevalece. El modelo puede pedir
 * ayuda humana adicional, pero nunca suprimir una derivación obligatoria.
 */
export function mergeHandoffDecisions(
  required: HandoffDecision,
  proposed: HandoffDecision,
): HandoffDecision {
  return required.handoff ? required : proposed;
}
