
export type AIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export interface AIGenerationResult {
  content: string;
  provider: string;
  model: string;
}

export interface AIProvider {
  generate(messages: AIMessage[]): Promise<AIGenerationResult>;
}
