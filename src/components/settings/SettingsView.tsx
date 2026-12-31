"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { deleteAllRooms, getAllRooms } from "@/lib/room-store";
import {
  clearPromptOverride,
  getPromptOverrides,
  setPromptOverride,
  type PromptOverrides,
  type PromptPurpose,
} from "@/lib/prompt-override-store";
import { useTheme, type ThemeMode } from "@/lib/theme";

const APP_VERSION = "0.1.0 (프로토타입)";

const themeOptions: { value: ThemeMode; label: ReactNode; "aria-label": string }[] = [
  { value: "system", label: <MonitorIcon width={13} height={13} />, "aria-label": "시스템 설정 따르기" },
  { value: "light", label: <SunIcon width={13} height={13} />, "aria-label": "라이트 모드" },
  { value: "dark", label: <MoonIcon width={13} height={13} />, "aria-label": "다크 모드" },
];

type LlmStatus =
  | { mode: "mock" }
  | { mode: "real"; provider: string; chatModel: string; analyzeModel: string }
  | { mode: "config_error"; message: string };

type SettingsStatus = {
  provider: string | null;
  status: LlmStatus;
  keys: { anthropic: boolean; gemini: boolean; openaiCompatible: boolean };
  accessCodeEnabled: boolean;
  promptOverrideAllowed: boolean;
};

type ConnectionTestResult =
  | { ok: true; provider: string; model: string; elapsedMs: number }
  | { ok: false; reason: string; message: string; elapsedMs: number };

type Prompts = { chat: string; analyze: string };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 text-[0.76rem] font-semibold text-[var(--ink-dim)]">{title}</h3>
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-1)] p-4">
        {children}
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[0.84rem]">
      <span className="text-[var(--ink-dim)]">{label}</span>
      <span className="text-right text-[var(--ink)]">{value}</span>
    </div>
  );
}

function PlaceholderRow({ label }: { label: string }) {
  return (
    <div className="flex cursor-not-allowed items-center justify-between text-[0.88rem] text-[var(--muted)]">
      {label}
      <span className="text-[0.68rem]">준비 중</span>
    </div>
  );
}

const PROMPT_LABELS: Record<PromptPurpose, string> = { chat: "채팅 프롬프트", analyze: "분석 프롬프트" };

/** Client-only — same reasoning as RoomChatView.tsx (localStorage has nothing to server-render). */
export function SettingsView() {
  const { mode, setMode } = useTheme();
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [prompts, setPrompts] = useState<Prompts | null>(null);
  const [overrides, setOverrides] = useState<PromptOverrides>(() => getPromptOverrides());
  const [openPrompt, setOpenPrompt] = useState<PromptPurpose | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [roomCount] = useState(() => getAllRooms().length);
  const [statusError, setStatusError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [statusRes, promptsRes] = await Promise.all([fetch("/api/settings-status"), fetch("/api/prompts")]);
        const statusData = await statusRes.json();
        const promptsData = await promptsRes.json();
        if (!cancelled) {
          setStatus(statusData);
          setPrompts(promptsData);
        }
      } catch {
        if (!cancelled) setStatusError(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleConnectionTest() {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/connection-test", { method: "POST" });
      setTestResult(await res.json());
    } catch {
      setTestResult({ ok: false, reason: "연결 실패", message: "요청을 보내지 못했어요.", elapsedMs: 0 });
    } finally {
      setIsTesting(false);
    }
  }

  function handlePromptChange(purpose: PromptPurpose, value: string) {
    setPromptOverride(purpose, value);
    setOverrides(getPromptOverrides());
  }

  function handlePromptReset(purpose: PromptPurpose) {
    clearPromptOverride(purpose);
    setOverrides(getPromptOverrides());
  }

  function handleDeleteAll() {
    if (!window.confirm("모든 방과 대화 기록이 영구적으로 삭제돼요. 계속할까요?")) return;
    deleteAllRooms();
    window.location.reload();
  }

  function handleExport() {
    const data = getAllRooms();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scenunion-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const keyLabel = (set: boolean) => (set ? "설정됨" : "없음");

  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-6">
      <Section title="테마">
        <Row
          label="화면 모드"
          value={<SegmentedControl value={mode} onChange={setMode} options={themeOptions} />}
        />
      </Section>

      <Section title="AI 연결 상태">
        {statusError || !status ? (
          <p className="text-[0.82rem] text-[var(--ink-dim)]">{statusError ? "상태를 불러오지 못했어요." : "불러오는 중이에요..."}</p>
        ) : (
          <>
            <Row label="공급자" value={status.provider ?? "설정되지 않음"} />
            <Row
              label="채팅 모델"
              value={status.status.mode === "real" ? status.status.chatModel : status.status.mode === "mock" ? "mock" : "—"}
            />
            <Row
              label="분석 모델"
              value={status.status.mode === "real" ? status.status.analyzeModel : status.status.mode === "mock" ? "mock" : "—"}
            />
            <Row label="Anthropic 키" value={keyLabel(status.keys.anthropic)} />
            <Row label="Gemini 키" value={keyLabel(status.keys.gemini)} />
            <Row label="OpenAI 호환 키" value={keyLabel(status.keys.openaiCompatible)} />
            <Row label="접근 코드 기능" value={status.accessCodeEnabled ? "켜짐" : "꺼짐"} />
            {status.status.mode === "config_error" && (
              <p className="text-[0.8rem] text-[var(--danger)]">설정 오류: {status.status.message}</p>
            )}

            <button
              type="button"
              onClick={handleConnectionTest}
              disabled={isTesting}
              className="mt-1 rounded-full border border-[var(--border-mid)] bg-[var(--surface-2)] px-4 py-2 text-[0.82rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)] disabled:opacity-50"
            >
              {isTesting ? "테스트하는 중이에요..." : "연결 테스트"}
            </button>

            {testResult && (
              <p className={`text-[0.8rem] ${testResult.ok ? "text-[var(--ink-dim)]" : "text-[var(--danger)]"}`}>
                {testResult.ok
                  ? `성공 (${testResult.provider} / ${testResult.model}, ${testResult.elapsedMs}ms)`
                  : `실패: ${testResult.reason} (${testResult.elapsedMs}ms)`}
              </p>
            )}
          </>
        )}
      </Section>

      <Section title="프롬프트">
        {!status || !prompts ? (
          <p className="text-[0.82rem] text-[var(--ink-dim)]">불러오는 중이에요...</p>
        ) : !status.promptOverrideAllowed ? (
          <p className="text-[0.82rem] text-[var(--ink-dim)]">서버에서 프롬프트 수정이 꺼져 있어요.</p>
        ) : (
          <p className="text-[0.78rem] text-[var(--ink-dim)]">
            여기서 수정한 내용은 이 브라우저에만 저장되고, 방에서 대화/분석할 때 실제로 사용돼요.
          </p>
        )}

        {prompts &&
          (["chat", "analyze"] as const).map((purpose) => (
            <div key={purpose} className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setOpenPrompt(openPrompt === purpose ? null : purpose)}
                className="flex items-center justify-between text-[0.84rem] text-[var(--ink)]"
              >
                {PROMPT_LABELS[purpose]}
                {overrides[purpose] !== undefined && (
                  <span className="text-[0.68rem] text-[var(--accent-line)]">수정됨</span>
                )}
              </button>
              {openPrompt === purpose && (
                <div className="flex flex-col gap-2">
                  <textarea
                    value={overrides[purpose] ?? prompts[purpose]}
                    onChange={(e) => handlePromptChange(purpose, e.target.value)}
                    readOnly={!status?.promptOverrideAllowed}
                    rows={8}
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-2)] p-3 font-mono text-[0.74rem] text-[var(--ink)] outline-none"
                  />
                  {status?.promptOverrideAllowed && (
                    <button
                      type="button"
                      onClick={() => handlePromptReset(purpose)}
                      disabled={overrides[purpose] === undefined}
                      className="self-start rounded-full border border-[var(--border-mid)] px-3 py-1 text-[0.74rem] text-[var(--ink-dim)] disabled:opacity-40"
                    >
                      기본값으로 되돌리기
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
      </Section>

      <Section title="데이터">
        <Row label="저장된 방" value={`${roomCount}개`} />
        <button
          type="button"
          onClick={handleExport}
          className="rounded-full border border-[var(--border-mid)] bg-[var(--surface-2)] px-4 py-2 text-[0.82rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)]"
        >
          데이터 내보내기
        </button>
        <button
          type="button"
          onClick={handleDeleteAll}
          className="rounded-full border border-[var(--danger)]/40 bg-[var(--danger-bg)] px-4 py-2 text-[0.82rem] text-[var(--danger)] transition-colors"
        >
          모든 데이터 삭제
        </button>
      </Section>

      <Section title="기타">
        <PlaceholderRow label="계정 정보" />
        <PlaceholderRow label="대화 리마인드 알림" />
        <PlaceholderRow label="고정된 방 표시" />
      </Section>

      <Section title="정보">
        <Row label="버전" value={APP_VERSION} />
      </Section>
    </div>
  );
}
