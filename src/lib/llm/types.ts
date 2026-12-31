export type LlmChatMessage = { role: "user" | "assistant"; content: string };

export type LlmPurpose = "chat" | "analyze";

export type LlmGenerateParams = {
  /** Which model (LLM_CHAT_MODEL vs LLM_ANALYZE_MODEL) and, for mock, which canned response to use. */
  purpose: LlmPurpose;
  system: string;
  messages: LlmChatMessage[];
  maxTokens: number;
  /** Only used by the mock adapter to fill in the `movie` field of its fixed sample analysis. */
  movieTitle?: string;
};

export type LlmGenerateResult = {
  text: string;
};

export class LlmConfigError extends Error {}
export class LlmRateLimitError extends Error {}
/** The provider blocked the prompt or response (safety filters), or returned no content for a reason other than empty output. */
export class LlmSafetyBlockError extends Error {}
