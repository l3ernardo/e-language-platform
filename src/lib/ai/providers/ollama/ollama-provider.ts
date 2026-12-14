
import type {
  AIMessage,
  AIProvider,
  AIGenerationResult,
} from "@/lib/ai/providers/ai-provider";

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
  error?: string;
};

const REQUEST_TIMEOUT_MS = 300_000;

const DEFAULT_MODEL = "qwen2.5-coder-32k:latest";

export class OllamaProvider implements AIProvider {
  async generate(
    messages: AIMessage[],
  ): Promise<AIGenerationResult> {
    const baseUrl =
      process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";

    const model =
      process.env.OLLAMA_MODEL ?? DEFAULT_MODEL;

    const inputChars = messages.reduce(
      (total, message) => total + message.content.length,
      0,
    );

    const startedAt = Date.now();

    console.info("[Ollama] Request started", {
      model,
      inputChars,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });

    let response: Response;

    try {
      response = await fetch(
        `${baseUrl.replace(/\/+$/, "")}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            format: "json",
            keep_alive: "10m",
            options: {
              temperature: 0.2,
              num_ctx: 8192,
              num_predict: 1200,
            },
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      );
    } catch (error) {
      const durationMs = Date.now() - startedAt;

      console.error("[Ollama] Request failed", {
        model,
        durationMs,
        errorName:
          error instanceof Error ? error.name : "Unknown",
        errorMessage:
          error instanceof Error ? error.message : String(error),
      });

      if (
        error instanceof Error &&
        error.name === "TimeoutError"
      ) {
        throw new Error(
          `Ollama request timed out after ${durationMs}ms.`,
          { cause: error },
        );
      }

      throw new Error(
        "Unable to connect to Ollama. Check that Ollama is running.",
        { cause: error },
      );
    }

    if (!response.ok) {
      const details = await response.text();

      throw new Error(
        `Ollama request failed (${response.status}): ${details}`,
      );
    }

    const result =
      (await response.json()) as OllamaChatResponse;

    const content = result.message?.content;

    if (!content) {
      throw new Error("Ollama returned an empty response.");
    }

    const durationMs = Date.now() - startedAt;

    console.info("[Ollama] Request completed", {
      model,
      durationMs,
      outputChars: content.length,
    });

    return {
      content,
      provider: "ollama",
      model,
    };
  }
}
