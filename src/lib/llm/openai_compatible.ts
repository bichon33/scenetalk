import { LlmConfigError, LlmRateLimitError, type LlmGenerateParams, type LlmGenerateResult } from "./types";

/**
 * For OpenAI-compatible gateways (OpenRouter, Groq, etc.) via LLM_BASE_URL.
 * Chat Completions shape (model/messages/roles, choices[0].message.content)
 * is the de-facto standard these gateways promise to replicate. Sends both
 * `max_tokens` and `max_completion_tokens` for the request's token cap: the
 * OpenAI SDK's own types mark `max_tokens` deprecated in favor of
 * `max_completion_tokens`, but third-party compatible gateways vary in which
 * one they actually read, so both are set to the same value.
 */
export async function generate(params: LlmGenerateParams, model: string): Promise<LlmGenerateResult> {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL?.trim();
  if (!apiKey) {
    throw new LlmConfigError("LLM_API_KEY가 설정되지 않았어요.");
  }
  if (!baseUrl) {
    throw new LlmConfigError("LLM_BASE_URL이 설정되지 않았어요.");
  }

  const messages = [
    { role: "system", content: params.system },
    ...params.messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: params.maxTokens,
      max_completion_tokens: params.maxTokens,
    }),
  });

  if (res.status === 429) {
    throw new LlmRateLimitError("OpenAI-compatible API rate limit");
  }
  if (!res.ok) {
    throw new Error(`OpenAI-compatible API error: ${res.status}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string") {
    throw new Error("OpenAI-compatible API returned no text content");
  }
  return { text };
}
