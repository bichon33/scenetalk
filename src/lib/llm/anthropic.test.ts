import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "./anthropic";
import { LlmConfigError, LlmRateLimitError } from "./types";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("anthropic adapter", () => {
  it("throws LlmConfigError when ANTHROPIC_API_KEY is missing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "claude-sonnet-5-6"),
    ).rejects.toBeInstanceOf(LlmConfigError);
  });

  it("sends the expected request shape and extracts text from a fake response", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ content: [{ type: "text", text: "hello from claude" }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await generate(
      { purpose: "chat", system: "be nice", messages: [{ role: "user", content: "hi" }], maxTokens: 123 },
      "claude-sonnet-5-6",
    );

    expect(result.text).toBe("hello from claude");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers["x-api-key"]).toBe("test-key");
    expect(init.headers["anthropic-version"]).toBe("2023-06-01");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("claude-sonnet-5-6");
    expect(body.max_tokens).toBe(123);
    expect(body.system).toEqual([
      { type: "text", text: "be nice", cache_control: { type: "ephemeral" } },
    ]);
    expect(body.messages).toEqual([{ role: "user", content: "hi" }]);
  });

  it("throws LlmRateLimitError on HTTP 429", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }));

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "claude-sonnet-5-6"),
    ).rejects.toBeInstanceOf(LlmRateLimitError);
  });

  it("throws a plain error on other non-ok statuses", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));

    await expect(
      generate({ purpose: "chat", system: "sys", messages: [], maxTokens: 100 }, "claude-sonnet-5-6"),
    ).rejects.toThrow("Anthropic API error: 500");
  });
});
