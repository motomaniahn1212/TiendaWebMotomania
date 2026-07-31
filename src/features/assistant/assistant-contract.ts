export type AssistantProductSuggestion = {
  name: string;
  slug: string;
  priceCents: number;
};

export type AssistantHandoffType =
  "stock" | "purchase" | "compatibility" | "wholesale" | "human" | "support" | "none";

export type AssistantResponse = {
  reply: string;
  handoff: boolean;
  handoffType: AssistantHandoffType;
  handoffReason: string;
  suggestions: AssistantProductSuggestion[];
};
