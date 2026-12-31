"use client";

import Link from "next/link";
import { useState } from "react";
import { getAllRooms, type Room } from "@/lib/room-store";

const MAX_RECENT = 3;

function formatRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

/**
 * Real rooms only — no mock/pinned data. Only ever mounted client-side
 * (see RecentRooms.tsx), so a plain lazy state initializer is fine.
 */
export function RecentRoomsInner() {
  const [rooms] = useState<Room[]>(() => getAllRooms().slice(0, MAX_RECENT));

  if (rooms.length === 0) return null;

  return (
    <div className="animate-rise-in w-full max-w-[620px]" style={{ animationDelay: "0.3s" }}>
      <p className="mb-3 text-center text-[0.74rem] text-[var(--ink-dim)]">최근 대화</p>
      <div className="flex flex-col gap-2">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/room/${room.id}`}
            className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-2.5 text-[0.85rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <span className="truncate">{room.movie.title}</span>
            <span className="shrink-0 pl-2 text-[0.72rem] text-[var(--muted)]">
              {room.messages.length > 0 ? formatRelative(room.updatedAt) : "새 방"}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
