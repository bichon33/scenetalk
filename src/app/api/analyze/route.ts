import { NextResponse } from "next/server";
import { runAnalysis } from "@/lib/anthropic";
import { renderAnalyzeSystemPrompt } from "@/lib/prompts";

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
    const analysis = await runAnalysis({ system, movieTitle: body.movie?.title ?? "" });
    return NextResponse.json(analysis);
  } catch {
    return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 502 });
  }
}
