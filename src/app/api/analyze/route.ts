import { NextResponse } from "next/server";
import { generate, LlmConfigError, LlmRateLimitError } from "@/lib/llm";
import { extractJson } from "@/lib/llm/parsing";
import { renderAnalyzeSystemPrompt } from "@/lib/prompts";

const MAX_TOKENS = 1500;
const MAX_ATTEMPTS = 2;

type AnalyzeRequestBody = {
  movie?: { title?: string; director?: string; genre?: string };
  watchStatus?: string;
  previousAnalysis?: unknown;
  messages?: { role: "user" | "assistant"; content: string }[];
};

export async function POST(request: Request) {
  let body: AnalyzeRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const transcript = messages.map((m) => `${m.role === "user" ? "유저" : "AI"}: ${m.content}`).join("\n");

  const system = await renderAnalyzeSystemPrompt({
    movie_title: body.movie?.title,
    director: body.movie?.director,
    genre: body.movie?.genre,
    watch_status: body.watchStatus,
    previous_analysis: body.previousAnalysis ? JSON.stringify(body.previousAnalysis) : undefined,
    transcript,
  });

  try {
    let lastError: unknown;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const { text, provider, model } = await generate({
        kind: "analyze",
        system,
        messages: [{ role: "user", content: "위 대화를 분석해 JSON으로 답해주세요." }],
        maxTokens: MAX_TOKENS,
        movieTitle: body.movie?.title,
      });
      try {
        const analysis = JSON.parse(extractJson(text));
        return NextResponse.json({ ...analysis, provider, model });
      } catch (parseErr) {
        lastError = parseErr;
      }
    }
    throw lastError ?? new Error("Failed to parse analysis JSON");
  } catch (err) {
    if (err instanceof LlmConfigError) {
      return NextResponse.json({ error: err.message, configError: true }, { status: 500 });
    }
    if (err instanceof LlmRateLimitError) {
      return NextResponse.json(
        { error: "요청이 많아 잠시 제한됐어요. 잠시 후 다시 시도해 주세요.", rateLimited: true },
        { status: 429 },
      );
    }
    return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
