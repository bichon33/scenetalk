"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BackIcon, MoreIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/IconButton";
import type { Room, WatchStatus } from "@/lib/room-store";

const WATCH_STATUS_OPTIONS: WatchStatus[] = ["봤음", "안 봤음", "확실치 않음"];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

export function ChatHeader({
  room,
  onWatchStatusChange,
  onResetHistory,
  onLeaveRoom,
}: {
  room: Room;
  onWatchStatusChange: (status: WatchStatus) => void;
  onResetHistory: () => void;
  onLeaveRoom: () => void;
}) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!statusOpen && !menuOpen) return;
    const close = (e: MouseEvent) => {
      if (statusOpen && statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [statusOpen, menuOpen]);

  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-[var(--hairline)] px-4 py-3.5">
      <Link href="/">
        <IconButton aria-label="뒤로 가기">
          <BackIcon />
        </IconButton>
      </Link>

      <div className="h-11 w-8 shrink-0 overflow-hidden rounded-[8px] bg-[var(--thumb-bg)]">
        {room.movie.posterUrl && (
          <Image src={room.movie.posterUrl} alt="" width={64} height={88} className="h-full w-full object-cover" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.95rem] font-semibold text-[var(--ink)]">{room.movie.title}</p>
        <p className="text-[0.72rem] text-[var(--ink-dim)]">시청일 {formatDate(room.createdAt)}</p>
      </div>

      <div ref={statusRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setStatusOpen((v) => !v)}
          className="rounded-full border border-[var(--border-mid)] bg-[var(--surface-1)] px-3 py-[6px] text-[0.76rem] whitespace-nowrap text-[var(--ink-dim)] transition-colors hover:bg-[var(--surface-2)]"
        >
          {room.watchStatus}
        </button>
        {statusOpen && (
          <div className="absolute top-[calc(100%+6px)] right-0 w-[120px] rounded-xl border border-[var(--border-soft)] bg-[var(--bg)] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)]">
            {WATCH_STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  onWatchStatusChange(status);
                  setStatusOpen(false);
                }}
                className="block w-full rounded-[8px] px-2.5 py-2 text-left text-[0.8rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
                style={{ color: status === room.watchStatus ? "var(--accent-line)" : undefined }}
              >
                {status}
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={menuRef} className="relative shrink-0">
        <IconButton aria-label="메뉴" onClick={() => setMenuOpen((v) => !v)}>
          <MoreIcon />
        </IconButton>
        {menuOpen && (
          <div className="absolute top-[calc(100%+6px)] right-0 w-[180px] rounded-xl border border-[var(--border-soft)] bg-[var(--bg)] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)]">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onResetHistory();
              }}
              className="block w-full rounded-[8px] px-3 py-2.5 text-left text-[0.86rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
            >
              대화기록 초기화
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="block w-full rounded-[8px] px-3 py-2.5 text-left text-[0.86rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
            >
              알림 끄기
            </button>
            <div className="my-1 h-px bg-[var(--border-soft)]" />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLeaveRoom();
              }}
              className="block w-full rounded-[8px] px-3 py-2.5 text-left text-[0.86rem] text-[var(--danger)] transition-colors hover:bg-[var(--surface-2)]"
            >
              방 나가기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
