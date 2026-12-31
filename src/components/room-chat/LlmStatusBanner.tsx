"use client";

import { useEffect, useState } from "react";

type LlmStatus =
  | { mode: "mock" }
  | { mode: "real"; provider: string; chatModel: string; analyzeModel: string }
  | { mode: "config_error"; message: string };

/**
 * So mock/misconfigured responses are never mistaken for the real thing.
 * Fetched once per mount rather than derived from chat/analyze responses,
 * so it's visible immediately — even before the first message is sent.
 */
export function LlmStatusBanner() {
  const [status, setStatus] = useState<LlmStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/llm-status");
        const data = await res.json();
        if (!cancelled) setStatus(data);
      } catch {
        if (!cancelled) setStatus(null);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!status || status.mode === "real") return null;

  if (status.mode === "mock") {
    return (
      <div className="shrink-0 bg-[var(--accent-dim)] px-4 py-2 text-center text-[0.76rem] text-[var(--ink)]">
        테스트 모드: 가짜 응답입니다
      </div>
    );
  }

  return (
    <div className="shrink-0 bg-[var(--danger-bg)] px-4 py-2 text-center text-[0.76rem] text-[var(--danger)]">
      설정 오류: {status.message}
    </div>
  );
}
