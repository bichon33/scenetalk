import {
  LlmConfigError,
  LlmRateLimitError,
  LlmSafetyBlockError,
  type LlmGenerateParams,
  type LlmGenerateResult,
} from "./types";

/**
 * Endpoint, auth header, and request/response field names confirmed directly
 * from Google's official @google/genai SDK source (the ai.google.dev docs
 * domain is unreachable from this environment): base URL + "v1beta" prefix,
 * `models/{model}:generateContent` path, `x-goog-api-key` header, and the
 * `contents[].role` ("user" | "model") / `systemInstruction` / `generationConfig
 * .maxOutputTokens` request shape all come from generateContentParametersToMldev
 * and generateContentConfigToMldev in the SDK's compiled output.
 */
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

export async function generate(params: LlmGenerateParams, model: string): Promise<LlmGenerateResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new LlmConfigError("GEMINI_API_KEY가 설정되지 않았어요.");
  }

  const contents = params.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const res = await fetch(`${BASE_URL}/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: {
      "x-goog-api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: params.system }] },
      generationConfig: { maxOutputTokens: params.maxTokens },
    }),
  });

  if (res.status === 429) {
    throw new LlmRateLimitError("요청이 많아 잠시 쉬어야 해요");
  }
  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status}`);
  }

  const data = await res.json();

  // The prompt itself can be blocked before any candidate is produced.
  const promptBlockReason = data?.promptFeedback?.blockReason;
  if (promptBlockReason) {
    throw new LlmSafetyBlockError(`Gemini blocked the prompt (${promptBlockReason})`);
  }

  const candidate = data?.candidates?.[0];
  const finishReason = candidate?.finishReason;
  if (finishReason && finishReason !== "STOP" && finishReason !== "MAX_TOKENS") {
    throw new LlmSafetyBlockError(`Gemini blocked the response (${finishReason})`);
  }

  const parts = candidate?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p: { text?: string }) => p.text ?? "").join("")
    : "";
  if (!text) {
    throw new LlmSafetyBlockError("Gemini returned an empty response");
  }
  return { text };
}
