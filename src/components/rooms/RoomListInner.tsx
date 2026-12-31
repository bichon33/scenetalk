"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SearchBox } from "@/components/ui/SearchBox";
import { getAllRooms, type Room } from "@/lib/room-store";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" });
}

/** Client-only — same reasoning as RoomChatView.tsx (localStorage has nothing to server-render). */
export function RoomListInner() {
  const [rooms] = useState<Room[]>(() => getAllRooms());
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) => r.movie.title.toLowerCase().includes(q));
  }, [rooms, query]);

  return (
    <div className="flex flex-1 flex-col px-5 py-5">
      <SearchBox
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="영화 제목으로 검색"
        className="mb-5"
      />

      {rooms.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-center text-[0.88rem] text-[var(--ink-dim)]">
          아직 만든 방이 없어요.
          <br />
          홈에서 영화 제목을 입력해 대화를 시작해 보세요.
        </p>
      ) : filtered.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-[0.88rem] text-[var(--ink-dim)]">
          검색 결과가 없어요.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((room) => (
            <Link
              key={room.id}
              href={`/room/${room.id}`}
              className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-3 transition-colors hover:bg-[var(--surface-2)]"
            >
              <div className="min-w-0">
                <p className="truncate text-[0.9rem] text-[var(--ink)]">{room.movie.title}</p>
                <p className="mt-0.5 text-[0.74rem] text-[var(--ink-dim)]">
                  {room.watchStatus} · {formatDate(room.updatedAt)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
