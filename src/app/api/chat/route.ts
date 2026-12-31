import { NextResponse } from "next/server";
import { generate, LlmConfigError, LlmRateLimitError, LlmSafetyBlockError, type LlmChatMessage } from "@/lib/llm";
import { defaultMeta, parseReplyAndMeta } from "@/lib/llm/parsing";
import { renderChatSystemPrompt } from "@/lib/prompts";

const MAX_USER_MESSAGES = 60;
const MAX_MESSAGE_LENGTH = 1000;
const KICKOFF_MESSAGE = "(대화 시작)";
const MAX_TOKENS = 600;
const ALLOW_PROMPT_OVERRIDE = process.env.ALLOW_PROMPT_OVERRIDE === "1";

type ChatRequestBody = {
  movie?: { title?: string; director?: string; genre?: string; overviewCast?: string };
  watchStatus?: string;
  previousAnalysis?: unknown;
  messages?: LlmChatMessage[];
  /** Browser-side scratch prompt from the settings page — only honored when ALLOW_PROMPT_OVERRIDE=1. */
  systemOverride?: string;
};

export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const userMessageCount = messages.filter((m) => m.role === "user").length;

  if (userMessageCount > MAX_USER_MESSAGES) {
    return NextResponse.json({ error: "이 방의 대화가 너무 길어요. 새 방에서 이어가 주세요." }, { status: 400 });
  }
  if (messages.some((m) => typeof m.content === "string" && m.content.length > MAX_MESSAGE_LENGTH)) {
    return NextResponse.json({ error: "메시지가 너무 길어요." }, { status: 400 });
  }

  const renderedSystem = await renderChatSystemPrompt({
    movie_title: body.movie?.title,
    director: body.movie?.director,
    genre: body.movie?.genre,
    overview_cast: body.movie?.overviewCast,
    watch_status: body.watchStatus,
    previous_analysis: body.previousAnalysis ? JSON.stringify(body.previousAnalysis) : undefined,
  });
  const system =
    ALLOW_PROMPT_OVERRIDE && typeof body.systemOverride === "string" && body.systemOverride.trim()
      ? body.systemOverride
      : renderedSystem;

  const callMessages: LlmChatMessage[] =
    messages.length > 0 ? messages : [{ role: "user", content: KICKOFF_MESSAGE }];

  try {
    const { text, provider, model } = await generate({
      purpose: "chat",
      system,
      messages: callMessages,
      maxTokens: MAX_TOKENS,
    });
    const { reply, meta } = text ? parseReplyAndMeta(text) : { reply: "", meta: defaultMeta() };
    return NextResponse.json({ reply, meta, provider, model });
  } catch (err) {
    if (err instanceof LlmConfigError) {
      return NextResponse.json({ error: err.message, configError: true }, { status: 500 });
    }
    if (err instanceof LlmRateLimitError) {
      return NextResponse.json({ error: err.message, rateLimited: true }, { status: 429 });
    }
    if (err instanceof LlmSafetyBlockError) {
      return NextResponse.json(
        { error: "응답이 안전 필터에 걸려서 만들어지지 않았어요. 메시지를 조금 다르게 표현해보세요.", safetyBlocked: true },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
