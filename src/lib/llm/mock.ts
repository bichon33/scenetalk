import type { LlmGenerateParams, LlmGenerateResult } from "./types";

const MOCK_CHAT_REPLIES = [
  "오 그 장면 기억나요. 어떤 부분이 제일 인상 깊었어요?",
  "그 캐릭터 결정이 재밌네요. 결말까지 보고 나니 느낌이 좀 달라졌어요?",
  "음악이나 색감 쪽은 어땠어요? 혹시 눈에 띄는 장면이 있었나요?",
  "비슷한 느낌의 다른 영화나 감독 작품이 떠오르기도 해요?",
  "그 부분이 왜 그렇게 느껴졌는지 조금 더 들려줄 수 있어요?",
];

function mockChat(params: LlmGenerateParams): LlmGenerateResult {
  const assistantCount = params.messages.filter((m) => m.role === "assistant").length;
  const reply = MOCK_CHAT_REPLIES[assistantCount % MOCK_CHAT_REPLIES.length];
  const ready = assistantCount + 1 >= 3;
  const meta = {
    ready,
    depth: Math.min(20 + assistantCount * 20, 100),
    covered: ["서사", "연출"],
    ended: false,
  };
  return { text: `${reply}\n<meta>${JSON.stringify(meta)}</meta>` };
}

function mockAnalysis(movieTitle: string | undefined): LlmGenerateResult {
  const analysis = {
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
  return { text: JSON.stringify(analysis) };
}

export async function generate(params: LlmGenerateParams): Promise<LlmGenerateResult> {
  if (params.purpose === "analyze") {
    return mockAnalysis(params.movieTitle);
  }
  return mockChat(params);
}
