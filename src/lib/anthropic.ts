import type { AnalysisResult, ChatMeta } from "@/lib/room-store";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

/** Confirmed on platform.claude.com/docs/en/models/overview (dateless pinned ID). */
const DEFAULT_MODEL = "claude-sonnet-5-6";

export type AnthropicMessage = { role: "user" | "assistant"; content: string };

function isMockMode(): boolean {
  return process.env.MOCK_AI === "1";
}

function getModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

async function callAnthropic(params: {
  system: string;
  messages: AnthropicMessage[];
  maxTokens: number;
}): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: getModel(),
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

  if (!res.ok) {
    // Never log response bodies here — they can echo back conversation content.
    throw new Error(`Anthropic API error: ${res.status}`);
  }

  const data = await res.json();
  const text = data?.content?.find((block: { type: string }) => block.type === "text")?.text;
  if (typeof text !== "string") {
    throw new Error("Anthropic API returned no text content");
  }
  return text;
}

const META_TAG_RE = /<meta>([\s\S]*?)<\/meta>\s*$/;

function defaultMeta(): ChatMeta {
  return { ready: false, depth: 0, covered: [], ended: false };
}

function parseReplyAndMeta(raw: string): { reply: string; meta: ChatMeta } {
  const match = raw.match(META_TAG_RE);
  if (!match) {
    return { reply: raw.trim(), meta: defaultMeta() };
  }
  const reply = raw.slice(0, match.index).trim();
  try {
    const parsed = JSON.parse(match[1]);
    const meta: ChatMeta = {
      ready: Boolean(parsed.ready),
      depth: typeof parsed.depth === "number" ? parsed.depth : 0,
      covered: Array.isArray(parsed.covered) ? parsed.covered : [],
      ended: Boolean(parsed.ended),
    };
    return { reply, meta };
  } catch {
    return { reply, meta: defaultMeta() };
  }
}

const MOCK_REPLIES = [
  "오 그 장면 기억나요. 어떤 부분이 제일 인상 깊었어요?",
  "그 캐릭터 결정이 재밌네요. 결말까지 보고 나니 느낌이 좀 달라졌어요?",
  "음악이나 색감 쪽은 어땠어요? 혹시 눈에 띄는 장면이 있었나요?",
  "비슷한 느낌의 다른 영화나 감독 작품이 떠오르기도 해요?",
  "그 부분이 왜 그렇게 느껴졌는지 조금 더 들려줄 수 있어요?",
];

function mockChat(messages: AnthropicMessage[]): { reply: string; meta: ChatMeta } {
  const assistantCount = messages.filter((m) => m.role === "assistant").length;
  const reply = MOCK_REPLIES[assistantCount % MOCK_REPLIES.length];
  const ready = assistantCount + 1 >= 3;
  return {
    reply,
    meta: { ready, depth: Math.min(20 + assistantCount * 20, 100), covered: ["서사", "연출"], ended: false },
  };
}

export async function runChatTurn(params: {
  system: string;
  messages: AnthropicMessage[];
}): Promise<{ reply: string; meta: ChatMeta }> {
  if (isMockMode()) {
    return mockChat(params.messages);
  }
  const raw = await callAnthropic({ system: params.system, messages: params.messages, maxTokens: 600 });
  return parseReplyAndMeta(raw);
}

function mockAnalysis(movieTitle: string): AnalysisResult {
  return {
    movie: movieTitle || "알 수 없는 영화",
    persona: "영화 애호가",
    persona_reason: "장면의 기능과 개인적 감상을 함께 이야기해서 두 관점이 뚜렷하게 나타났어요.",
    strength: "인물의 선택이 결말에 미치는 영향을 스스로 연결해서 설명했어요.",
    weakness: "연출이나 음악 쪽은 아직 이야기가 적었어요.",
    keywords: ["빌런의 서사", "느린 호흡", "음악이 끌고 가는 장면"],
    depth_percent: 55,
    angles_covered: ["서사", "연출"],
    signals: {
      term: { level: "중", evidence: "'복선'이라는 표현을 썼어요." },
      comparison: { level: "근거 없음", evidence: "대화에서 다루지 않음" },
      structure: { level: "중", evidence: "결말이 앞 장면 때문에 다르게 읽힌다고 설명했어요." },
      context: { level: "근거 없음", evidence: "대화에서 다루지 않음" },
    },
    confidence: "중",
  };
}

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  return (fenced ? fenced[1] : raw).trim();
}

export async function runAnalysis(params: { system: string; movieTitle: string }): Promise<AnalysisResult> {
  if (isMockMode()) {
    return mockAnalysis(params.movieTitle);
  }

  const messages: AnthropicMessage[] = [{ role: "user", content: "위 대화를 분석해 JSON으로 답해주세요." }];

  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await callAnthropic({ system: params.system, messages, maxTokens: 1500 });
    try {
      return JSON.parse(extractJson(raw)) as AnalysisResult;
    } catch {
      if (attempt === 1) {
        throw new Error("Failed to parse analysis JSON after retry");
      }
    }
  }
  throw new Error("Unreachable");
}
