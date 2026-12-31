import { NextResponse } from "next/server";
import { generate, LlmConfigError, LlmRateLimitError, LlmSafetyBlockError } from "@/lib/llm";

/**
 * Fires one very short real request through the configured provider/chat
 * model, so the settings page can confirm the connection actually works
 * (not just that env vars are set). Always responds 200 — success/failure is
 * in the body — so the settings page doesn't need separate HTTP-status logic.
 */
export async function POST() {
  const startedAt = Date.now();
  try {
    const { provider, model } = await generate({
      purpose: "chat",
      system: "당신은 연결 테스트용입니다. '테스트 성공'이라고만 답하세요.",
      messages: [{ role: "user", content: "연결 테스트" }],
      maxTokens: 20,
    });
    return NextResponse.json({ ok: true, provider, model, elapsedMs: Date.now() - startedAt });
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    if (err instanceof LlmConfigError) {
      return NextResponse.json({ ok: false, reason: "설정 오류", message: err.message, elapsedMs });
    }
    if (err instanceof LlmRateLimitError) {
      return NextResponse.json({ ok: false, reason: "요청 한도 초과 (429)", message: err.message, elapsedMs });
    }
    if (err instanceof LlmSafetyBlockError) {
      return NextResponse.json({ ok: false, reason: "안전 필터에 걸림", message: err.message, elapsedMs });
    }

    const message = err instanceof Error ? err.message : String(err);
    let reason = "연결 실패";
    if (/\b401\b/.test(message)) reason = "키가 잘못됐을 수 있어요 (401)";
    else if (/\b403\b/.test(message)) reason = "권한이 없을 수 있어요 (403)";
    else if (/\b404\b/.test(message)) reason = "모델 ID가 잘못됐을 수 있어요 (404)";
    else if (/\b5\d\d\b/.test(message)) reason = "제공자 서버 오류";
    return NextResponse.json({ ok: false, reason, message, elapsedMs });
  }
}
