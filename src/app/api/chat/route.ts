import { NextResponse } from "next/server";
import { runChatTurn, type AnthropicMessage } from "@/lib/anthropic";
import { renderChatSystemPrompt } from "@/lib/prompts";

const MAX_USER_MESSAGES = 60;
const MAX_MESSAGE_LENGTH = 1000;
const KICKOFF_MESSAGE = "(대화 시작)";

type ChatRequestBody = {
  movie?: { title?: string; director?: string; genre?: string; overviewCast?: string };
  watchStatus?: string;
  previousAnalysis?: unknown;
  messages?: AnthropicMessage[];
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

  const system = await renderChatSystemPrompt({
    movie_title: body.movie?.title,
    director: body.movie?.director,
    genre: body.movie?.genre,
    overview_cast: body.movie?.overviewCast,
    watch_status: body.watchStatus,
    previous_analysis: body.previousAnalysis ? JSON.stringify(body.previousAnalysis) : undefined,
  });

  const callMessages: AnthropicMessage[] =
    messages.length > 0 ? messages : [{ role: "user", content: KICKOFF_MESSAGE }];

  try {
    const { reply, meta } = await runChatTurn({ system, messages: callMessages });
    return NextResponse.json({ reply, meta });
  } catch {
    return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
