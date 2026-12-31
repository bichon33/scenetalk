import { LlmConfigError, LlmRateLimitError, type LlmGenerateParams, type LlmGenerateResult } from "./types";

const API_URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2023-06-01";

export async function generate(params: LlmGenerateParams, model: string): Promise<LlmGenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new LlmConfigError("ANTHROPIC_API_KEY가 설정되지 않았어요.");
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": API_VERSION,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: params.maxTokens,
      system: [
        {
          type: "text",
          text: params.system,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: params.messages,
    }),
  });

  if (res.status === 429) {
    throw new LlmRateLimitError("Anthropic API rate limit");
  }
  if (!res.ok) {
    // Never log response bodies here — they can echo back conversation content.
    throw new Error(`Anthropic API error: ${res.status}`);
  }

  const data = await res.json();
  const text = data?.content?.find((block: { type: string }) => block.type === "text")?.text;
  if (typeof text !== "string") {
    throw new Error("Anthropic API returned no text content");
  }
  return { text };
}
