import { afterEach, describe, expect, it, vi } from "vitest";
import { getLlmStatus } from "./index";

afterEach(() => {
  vi.unstubAllEnvs();
});

function clearAllLlmEnv() {
  for (const key of [
    "MOCK_AI",
    "LLM_PROVIDER",
    "LLM_MODEL",
    "ANTHROPIC_API_KEY",
    "GEMINI_API_KEY",
    "LLM_API_KEY",
    "LLM_BASE_URL",
  ]) {
    vi.stubEnv(key, "");
  }
}

describe("getLlmStatus", () => {
  it("is mock when MOCK_AI=1, regardless of LLM_PROVIDER", () => {
    clearAllLlmEnv();
    vi.stubEnv("MOCK_AI", "1");
    expect(getLlmStatus()).toEqual({ mode: "mock" });
  });

  it("is mock when LLM_PROVIDER=mock", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "mock");
    expect(getLlmStatus()).toEqual({ mode: "mock" });
  });

  it("is a config error when LLM_PROVIDER is unset (never silently mocks)", () => {
    clearAllLlmEnv();
    expect(getLlmStatus().mode).toBe("config_error");
  });

  it("is a config error when LLM_PROVIDER is an unknown value", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "something-else");
    expect(getLlmStatus().mode).toBe("config_error");
  });

  it("is a config error when LLM_MODEL is empty for a real provider", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "key");
    expect(getLlmStatus().mode).toBe("config_error");
  });

  it("is a config error when the provider's key is missing", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("LLM_MODEL", "claude-sonnet-5-6");
    expect(getLlmStatus().mode).toBe("config_error");
  });

  it("is real once provider, model, and key are all set (anthropic)", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    vi.stubEnv("LLM_MODEL", "claude-sonnet-5-6");
    vi.stubEnv("ANTHROPIC_API_KEY", "key");
    expect(getLlmStatus()).toEqual({ mode: "real", provider: "anthropic", model: "claude-sonnet-5-6" });
  });

  it("is real once provider, model, and key are all set (gemini)", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "gemini");
    vi.stubEnv("LLM_MODEL", "gemini-4-hydrogen");
    vi.stubEnv("GEMINI_API_KEY", "key");
    expect(getLlmStatus()).toEqual({ mode: "real", provider: "gemini", model: "gemini-4-hydrogen" });
  });

  it("is a config error for openai_compatible when LLM_BASE_URL is missing even if LLM_API_KEY is set", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "openai_compatible");
    vi.stubEnv("LLM_MODEL", "some-model");
    vi.stubEnv("LLM_API_KEY", "key");
    expect(getLlmStatus().mode).toBe("config_error");
  });

  it("is real for openai_compatible once model, key, and base URL are all set", () => {
    clearAllLlmEnv();
    vi.stubEnv("LLM_PROVIDER", "openai_compatible");
    vi.stubEnv("LLM_MODEL", "some-model");
    vi.stubEnv("LLM_API_KEY", "key");
    vi.stubEnv("LLM_BASE_URL", "https://openrouter.ai/api/v1");
    expect(getLlmStatus()).toEqual({
      mode: "real",
      provider: "openai_compatible",
      model: "some-model",
    });
  });
});
