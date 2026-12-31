import { NextResponse } from "next/server";
import { generate, LlmConfigError, LlmRateLimitError, LlmSafetyBlockError } from "@/lib/llm";
import { extractJson } from "@/lib/llm/parsing";
import { renderAnalyzeSystemPrompt } from "@/lib/prompts";

const MAX_TOKENS = 1500;
const MAX_ATTEMPTS = 2;
const ALLOW_PROMPT_OVERRIDE = process.env.ALLOW_PROMPT_OVERRIDE === "1";

type AnalyzeRequestBody = {
  movie?: { title?: string; director?: string; genre?: string };
  watchStatus?: string;
  previousAnalysis?: unknown;
  messages?: { role: "user" | "assistant"; content: string }[];
  /** Browser-side scratch prompt from the settings page — only honored when ALLOW_PROMPT_OVERRIDE=1. */
  systemOverride?: string;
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

  const renderedSystem = await renderAnalyzeSystemPrompt({
    movie_title: body.movie?.title,
    director: body.movie?.director,
    genre: body.movie?.genre,
    watch_status: body.watchStatus,
    previous_analysis: body.previousAnalysis ? JSON.stringify(body.previousAnalysis) : undefined,
    transcript,
  });
  const system =
    ALLOW_PROMPT_OVERRIDE && typeof body.systemOverride === "string" && body.systemOverride.trim()
      ? body.systemOverride
      : renderedSystem;

  try {
    let lastError: unknown;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const { text, provider, model } = await generate({
        purpose: "analyze",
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
      return NextResponse.json({ error: err.message, rateLimited: true }, { status: 429 });
    }
    if (err instanceof LlmSafetyBlockError) {
      return NextResponse.json(
        { error: "응답이 안전 필터에 걸려서 만들어지지 않았어요. 잠시 후 다시 시도해보세요.", safetyBlocked: true },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
