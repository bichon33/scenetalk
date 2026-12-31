import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "./openai_compatible";
import { LlmConfigError, LlmRateLimitError } from "./types";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("openai_compatible adapter", () => {
  it("throws LlmConfigError when LLM_API_KEY is missing", async () => {
    vi.stubEnv("LLM_API_KEY", "");
    vi.stubEnv("LLM_BASE_URL", "https://openrouter.ai/api/v1");
    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "some-model"),
    ).rejects.toBeInstanceOf(LlmConfigError);
  });

  it("throws LlmConfigError when LLM_BASE_URL is missing", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_BASE_URL", "");
    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "some-model"),
    ).rejects.toBeInstanceOf(LlmConfigError);
  });

  it("sends the expected request shape and extracts text from a fake response", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_BASE_URL", "https://openrouter.ai/api/v1/");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "hello from gateway" } }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generate(
      { purpose: "chat", system: "be nice", messages: [{ role: "user", content: "hi" }], maxTokens: 123 },
      "some-model",
    );

    expect(result.text).toBe("hello from gateway");
    const [url, init] = fetchMock.mock.calls[0];
    // trailing slash on LLM_BASE_URL must not produce a double slash
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(init.headers.authorization).toBe("Bearer test-key");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("some-model");
    expect(body.max_tokens).toBe(123);
    expect(body.max_completion_tokens).toBe(123);
    expect(body.messages).toEqual([
      { role: "system", content: "be nice" },
      { role: "user", content: "hi" },
    ]);
  });

  it("throws LlmRateLimitError on HTTP 429", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_BASE_URL", "https://openrouter.ai/api/v1");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }));

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "some-model"),
    ).rejects.toBeInstanceOf(LlmRateLimitError);
  });
});
