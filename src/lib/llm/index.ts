import * as anthropicAdapter from "./anthropic";
import { GEMINI_DEFAULT_MODEL } from "./defaults";
import * as geminiAdapter from "./gemini";
import * as mockAdapter from "./mock";
import * as openaiCompatibleAdapter from "./openai_compatible";
import { LlmConfigError, type LlmGenerateParams, type LlmPurpose } from "./types";

export * from "./types";

export type LlmProvider = "anthropic" | "gemini" | "openai_compatible";

export type LlmStatus =
  | { mode: "mock" }
  | { mode: "real"; provider: LlmProvider; chatModel: string; analyzeModel: string }
  | { mode: "config_error"; message: string };

const REAL_ADAPTERS: Record<LlmProvider, typeof anthropicAdapter> = {
  anthropic: anthropicAdapter,
  gemini: geminiAdapter,
  openai_compatible: openaiCompatibleAdapter,
};

function isRealProvider(value: string): value is LlmProvider {
  return value === "anthropic" || value === "gemini" || value === "openai_compatible";
}

/** LLM_CHAT_MODEL / LLM_ANALYZE_MODEL, falling back to LLM_MODEL, then (gemini only) a hardcoded default. */
function resolveModel(provider: LlmProvider, purpose: LlmPurpose): string | null {
  const purposeKey = purpose === "chat" ? "LLM_CHAT_MODEL" : "LLM_ANALYZE_MODEL";
  const purposeModel = process.env[purposeKey]?.trim();
  if (purposeModel) return purposeModel;

  const commonModel = process.env.LLM_MODEL?.trim();
  if (commonModel) return commonModel;

  if (provider === "gemini" && GEMINI_DEFAULT_MODEL) return GEMINI_DEFAULT_MODEL;

  return null;
}

/**
 * Central place that decides mock vs. real vs. "misconfigured" — nothing
 * silently falls back to mock just because a key is missing (see the task
 * spec: missing LLM_PROVIDER/keys must surface a banner, not quietly mock).
 */
export function getLlmStatus(): LlmStatus {
  if (process.env.MOCK_AI === "1") return { mode: "mock" };

  const rawProvider = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (rawProvider === "mock") return { mode: "mock" };

  if (!rawProvider) {
    return {
      mode: "config_error",
      message: "LLM_PROVIDER가 설정되지 않았어요. (anthropic / gemini / openai_compatible / mock 중 하나로 설정해주세요)",
    };
  }
  if (!isRealProvider(rawProvider)) {
    return { mode: "config_error", message: `LLM_PROVIDER 값을 알 수 없어요: "${rawProvider}"` };
  }

  const chatModel = resolveModel(rawProvider, "chat");
  const analyzeModel = resolveModel(rawProvider, "analyze");
  if (!chatModel || !analyzeModel) {
    return {
      mode: "config_error",
      message: "LLM_MODEL (또는 LLM_CHAT_MODEL / LLM_ANALYZE_MODEL)이 설정되지 않았어요.",
    };
  }

  if (rawProvider === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    return { mode: "config_error", message: "ANTHROPIC_API_KEY가 설정되지 않았어요." };
  }
  if (rawProvider === "gemini" && !process.env.GEMINI_API_KEY) {
    return { mode: "config_error", message: "GEMINI_API_KEY가 설정되지 않았어요." };
  }
  if (rawProvider === "openai_compatible" && (!process.env.LLM_API_KEY || !process.env.LLM_BASE_URL?.trim())) {
    return { mode: "config_error", message: "LLM_API_KEY / LLM_BASE_URL이 설정되지 않았어요." };
  }

  return { mode: "real", provider: rawProvider, chatModel, analyzeModel };
}

export async function generate(
  params: LlmGenerateParams,
): Promise<{ text: string; provider: string; model: string }> {
  const status = getLlmStatus();

  if (status.mode === "config_error") {
    throw new LlmConfigError(status.message);
  }
  if (status.mode === "mock") {
    const result = await mockAdapter.generate(params);
    return { ...result, provider: "mock", model: "mock" };
  }

  const model = params.purpose === "chat" ? status.chatModel : status.analyzeModel;
  const adapter = REAL_ADAPTERS[status.provider];
  const result = await adapter.generate(params, model);
  return { ...result, provider: status.provider, model };
}
