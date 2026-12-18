import type { AIProvider } from "@/lib/ai/providers/ai-provider";
import { OllamaProvider } from "@/lib/ai/providers/ollama/ollama-provider";

/**
 * Centralizes AI provider construction for application use cases.
 *
 * Provider-specific configuration remains owned by the provider adapter,
 * preserving the existing OLLAMA_BASE_URL and OLLAMA_MODEL environment
 * configuration without exposing it to application services.
 */
export function createAIProvider(): AIProvider {
  return new OllamaProvider();
}
