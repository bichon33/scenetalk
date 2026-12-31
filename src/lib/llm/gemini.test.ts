import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "./gemini";
import { LlmConfigError, LlmRateLimitError, LlmSafetyBlockError } from "./types";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("gemini adapter", () => {
  it("throws LlmConfigError when GEMINI_API_KEY is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "gemini-test-model"),
    ).rejects.toBeInstanceOf(LlmConfigError);
  });

  it("sends the expected request shape and extracts text from a fake response", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: "hello " }, { text: "from gemini" }] } }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generate(
      {
        purpose: "chat",
        system: "be nice",
        messages: [
          { role: "user", content: "hi" },
          { role: "assistant", content: "yo" },
        ],
        maxTokens: 123,
      },
      "gemini-test-model",
    );

    expect(result.text).toBe("hello from gemini");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent",
    );
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(init.body);
    expect(body.systemInstruction).toEqual({ parts: [{ text: "be nice" }] });
    expect(body.generationConfig).toEqual({ maxOutputTokens: 123 });
    expect(body.contents).toEqual([
      { role: "user", parts: [{ text: "hi" }] },
      { role: "model", parts: [{ text: "yo" }] },
    ]);
  });

  it("throws LlmRateLimitError on HTTP 429", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }));

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "gemini-test-model"),
    ).rejects.toBeInstanceOf(LlmRateLimitError);
  });

  it("throws LlmSafetyBlockError when the prompt itself was blocked", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ promptFeedback: { blockReason: "SAFETY" } }),
      }),
    );

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "gemini-test-model"),
    ).rejects.toBeInstanceOf(LlmSafetyBlockError);
  });

  it("throws LlmSafetyBlockError when the response's finishReason isn't STOP/MAX_TOKENS", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ finishReason: "SAFETY", content: { parts: [] } }] }),
      }),
    );

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "gemini-test-model"),
    ).rejects.toBeInstanceOf(LlmSafetyBlockError);
  });

  it("throws LlmSafetyBlockError when the response has no text content", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ finishReason: "STOP", content: { parts: [] } }] }),
      }),
    );

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "gemini-test-model"),
    ).rejects.toBeInstanceOf(LlmSafetyBlockError);
  });
});
