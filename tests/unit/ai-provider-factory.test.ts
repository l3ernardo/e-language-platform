import { describe, expect, it } from "vitest";

import { createAIProvider } from "@/lib/ai/providers/ai-provider-factory";
import { OllamaProvider } from "@/lib/ai/providers/ollama/ollama-provider";

describe("createAIProvider", () => {
  it("creates the currently configured Ollama provider adapter", () => {
    expect(createAIProvider()).toBeInstanceOf(OllamaProvider);
  });
});
