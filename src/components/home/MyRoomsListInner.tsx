"use client";

import Link from "next/link";
import { useState } from "react";
import { getAllRooms, type Room } from "@/lib/room-store";

/**
 * Temporary stand-in for a real room-list page (out of scope for this
 * prototype) — just enough to get back into a room you already started,
 * for testing. Only ever mounted client-side (see MyRoomsList.tsx), so a
 * plain lazy state initializer is fine — there's no server-rendered
 * version of this to mismatch against.
 */
export function MyRoomsListInner() {
  const [rooms] = useState<Room[]>(() => getAllRooms());

  if (rooms.length === 0) return null;

  return (
    <div className="animate-rise-in w-full max-w-[620px]" style={{ animationDelay: "0.45s" }}>
      <p className="mb-3 text-center text-[0.74rem] text-[var(--ink-dim)]">내 방</p>
      <div className="flex flex-col gap-2">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/room/${room.id}`}
            className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-2.5 text-[0.85rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <span className="truncate">{room.movie.title}</span>
            <span className="shrink-0 pl-2 text-[0.72rem] text-[var(--muted)]">
              {new Date(room.updatedAt).toLocaleDateString("ko-KR")}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
