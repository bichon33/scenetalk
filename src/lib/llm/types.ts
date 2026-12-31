export type LlmChatMessage = { role: "user" | "assistant"; content: string };

export type LlmGenerateParams = {
  /** Lets the mock adapter tell a chat turn from an analyze call; real adapters ignore it. */
  kind: "chat" | "analyze";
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
