"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { AppFrame } from "@/components/layout/AppFrame";
import { LlmStatusBanner } from "@/components/room-chat/LlmStatusBanner";
import { Tag } from "@/components/ui/Tag";
import { getRoom, type Room } from "@/lib/room-store";

/** Client-only, same reasoning as RoomChatView — see that file's comment. */
export function RoomResultView({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room] = useState<Room | null>(() => getRoom(roomId));
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    if (room === null || !room.analysis) {
      router.replace(`/room/${roomId}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!room || !room.analysis) {
    return (
      <AppFrame>
        <div className="flex flex-1 items-center justify-center text-[0.9rem] text-[var(--ink-dim)]">
          불러오는 중이에요...
        </div>
      </AppFrame>
    );
  }

  const a = room.analysis;

  return (
    <AppFrame>
      <LlmStatusBanner />

      <div className="flex shrink-0 items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
        <h2 className="m-0 text-[1.02rem] font-semibold">취향 분석 결과</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6">
        <div className="text-center">
          <p className="text-[0.78rem] text-[var(--ink-dim)]">{a.movie}</p>
          <p className="mt-2 text-[1.9rem] font-bold tracking-tight text-[var(--ink)]">{a.persona}</p>
          <p className="mt-2 text-[0.88rem] text-[var(--ink-dim)]">{a.persona_reason}</p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-1)] p-4">
            <p className="text-[0.76rem] font-semibold text-[var(--ink-dim)]">강점</p>
            <p className="mt-1.5 text-[0.9rem] text-[var(--ink)]">{a.strength}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-1)] p-4">
            <p className="text-[0.76rem] font-semibold text-[var(--ink-dim)]">아직 덜 다룬 부분</p>
            <p className="mt-1.5 text-[0.9rem] text-[var(--ink)]">{a.weakness}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-3 text-[0.78rem] font-semibold text-[var(--ink-dim)]">취향 키워드</p>
          <div className="flex flex-wrap gap-2">
            {a.keywords.map((k) => (
              <Tag key={k}>{k}</Tag>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4">
          <div className="flex-1">
            <p className="text-[0.78rem] font-semibold text-[var(--ink-dim)]">분석 퍼센트</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full bg-[var(--accent-line)]"
                style={{ width: `${Math.max(0, Math.min(100, a.depth_percent))}%` }}
              />
            </div>
          </div>
          <p className="text-[1.1rem] font-semibold text-[var(--ink)]">{a.depth_percent}%</p>
        </div>

        <p className="mt-2 text-[0.76rem] text-[var(--ink-dim)]">신뢰도: {a.confidence}</p>

        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          className="mt-8 flex w-full items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-3 text-[0.82rem] text-[var(--ink-dim)]"
        >
          개발용 상세
          <ChevronRightIcon className={`transition-transform ${detailsOpen ? "rotate-90" : ""}`} />
        </button>

        {detailsOpen && (
          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[var(--border-soft)] p-4 text-[0.8rem]">
            {(
              [
                ["term", "용어 전문성"],
                ["comparison", "비교작품 인용"],
                ["structure", "서사/연출 구조"],
                ["context", "맥락/배경 지식"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <p className="font-semibold text-[var(--ink)]">
                  {label}: <span className="text-[var(--ink-dim)]">{a.signals[key].level}</span>
                </p>
                <p className="mt-0.5 text-[var(--ink-dim)]">{a.signals[key].evidence}</p>
              </div>
            ))}
            <div>
              <p className="font-semibold text-[var(--ink)]">다룬 관점</p>
              <p className="mt-0.5 text-[var(--ink-dim)]">{a.angles_covered.join(", ") || "없음"}</p>
            </div>
            <div>
              <p className="font-semibold text-[var(--ink)]">공급자 / 모델</p>
              <p className="mt-0.5 text-[var(--ink-dim)]">{a.provider ?? "없음"} / {a.model ?? "없음"}</p>
            </div>
          </div>
        )}

        <Link
          href={`/room/${room.id}`}
          className="mt-8 block rounded-full border border-[var(--border-mid)] bg-[var(--surface-1)] px-4 py-3 text-center text-[0.88rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
        >
          채팅방으로 돌아가기
        </Link>
      </div>
    </AppFrame>
  );
}
