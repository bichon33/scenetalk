"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppFrame } from "@/components/layout/AppFrame";
import { ChatComposer } from "@/components/room-chat/ChatComposer";
import { ChatHeader } from "@/components/room-chat/ChatHeader";
import { ChatMessageBubble, ChatTypingBubble } from "@/components/room-chat/ChatMessageBubble";
import { LlmStatusBanner } from "@/components/room-chat/LlmStatusBanner";
import { getPromptOverrides } from "@/lib/prompt-override-store";
import {
  deleteRoom,
  getRoom,
  resetRoomMessages,
  saveRoom,
  updateWatchStatus,
  type ChatMessage,
  type Room,
  type WatchStatus,
} from "@/lib/room-store";

const MAX_USER_MESSAGES = 60;

/**
 * This view is only ever mounted client-side (see the `dynamic(..., { ssr:
 * false })` wrapper in app/room/[id]/page.tsx) — room data lives in
 * localStorage, so there's nothing meaningful to server-render. That lets
 * the initial load be a plain lazy useState initializer instead of an
 * effect that calls setState (which `react-hooks/set-state-in-effect`
 * rightly flags): there's no server-rendered version for it to mismatch
 * against. The `key={roomId}` on the caller forces a fresh mount — and a
 * fresh lazy-init read — whenever the user switches rooms.
 */
export function RoomChatView({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(() => getRoom(roomId));
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasKickedOffRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (room === null) {
      router.replace("/");
      return;
    }
    if (room.messages.length === 0 && !hasKickedOffRef.current) {
      hasKickedOffRef.current = true;
      void sendToAi(room);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room?.messages.length, isSending]);

  async function sendToAi(currentRoom: Room) {
    setIsSending(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          movie: {
            title: currentRoom.movie.title,
            director: currentRoom.movie.director,
            genre: currentRoom.movie.genre,
            overviewCast: currentRoom.movie.overviewCast,
          },
          watchStatus: currentRoom.watchStatus,
          previousAnalysis: currentRoom.analysis,
          messages: currentRoom.messages.map((m) => ({ role: m.role, content: m.content })),
          systemOverride: getPromptOverrides().chat,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "잠시 후 다시 시도해 주세요.");
      const mergedReady = Boolean(currentRoom.latestMeta?.ready) || Boolean(data.meta?.ready);
      const meta = { ...data.meta, ready: mergedReady };
      const updated: Room = {
        ...currentRoom,
        messages: [...currentRoom.messages, { role: "assistant", content: data.reply, meta }],
        latestMeta: meta,
        provider: data.provider,
        model: data.model,
      };
      saveRoom(updated);
      setRoom(updated);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "잠시 후 다시 시도해 주세요.");
    } finally {
      setIsSending(false);
    }
  }

  function handleSend(text: string) {
    if (!room) return;
    const userMessage: ChatMessage = { role: "user", content: text };
    const updated: Room = { ...room, messages: [...room.messages, userMessage] };
    saveRoom(updated);
    setRoom(updated);
    void sendToAi(updated);
  }

  function handleRetry() {
    if (!room) return;
    void sendToAi(room);
  }

  function handleWatchStatusChange(status: WatchStatus) {
    if (!room) return;
    const updated = updateWatchStatus(room.id, status);
    if (updated) setRoom(updated);
  }

  function handleResetHistory() {
    if (!room) return;
    const cleared = resetRoomMessages(room.id);
    if (!cleared) return;
    hasKickedOffRef.current = false;
    setRoom(cleared);
  }

  function handleLeaveRoom() {
    if (!room) return;
    if (!window.confirm("이 방을 나가면 대화 내용이 삭제돼요. 나가시겠어요?")) return;
    deleteRoom(room.id);
    router.push("/");
  }

  async function handleAnalyze() {
    if (!room) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          movie: { title: room.movie.title, director: room.movie.director, genre: room.movie.genre },
          watchStatus: room.watchStatus,
          previousAnalysis: room.analysis,
          messages: room.messages.map((m) => ({ role: m.role, content: m.content })),
          systemOverride: getPromptOverrides().analyze,
        }),
      });
      const analysis = await res.json();
      if (!res.ok) throw new Error(analysis?.error || "잠시 후 다시 시도해 주세요.");
      saveRoom({ ...room, analysis });
      router.push(`/room/${room.id}/result`);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "잠시 후 다시 시도해 주세요.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  if (!room) {
    return (
      <AppFrame>
        <div className="flex flex-1 items-center justify-center text-[0.9rem] text-[var(--ink-dim)]">
          불러오는 중이에요...
        </div>
      </AppFrame>
    );
  }

  const userMessageCount = room.messages.filter((m) => m.role === "user").length;
  const overLimit = userMessageCount >= MAX_USER_MESSAGES;
  const showAnalyzeButton = Boolean(room.latestMeta?.ready);
  const lastMessage = room.messages[room.messages.length - 1];

  return (
    <AppFrame>
      <LlmStatusBanner />

      <ChatHeader
        room={room}
        onWatchStatusChange={handleWatchStatusChange}
        onResetHistory={handleResetHistory}
        onLeaveRoom={handleLeaveRoom}
      />

      {room.analysis && (
        <Link
          href={`/room/${room.id}/result`}
          className="shrink-0 border-b border-[var(--hairline)] px-4 py-2 text-center text-[0.76rem] text-[var(--accent-line)] transition-colors hover:bg-[var(--surface-1)]"
        >
          분석 결과 보기
        </Link>
      )}

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {room.messages.map((message, i) => (
          <ChatMessageBubble key={i} message={message} />
        ))}
        {isSending && <ChatTypingBubble />}

        {showAnalyzeButton && !isSending && lastMessage?.role === "assistant" && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="rounded-full border border-[var(--border-mid)] bg-[var(--surface-1)] px-4 py-2 text-[0.8rem] text-[var(--ink-dim)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-50"
            >
              {isAnalyzing ? "분석하는 중이에요..." : "대화 분석하기"}
            </button>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center gap-2 pt-1 text-center">
            <p className="text-[0.82rem] text-[var(--danger)]">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-full border border-[var(--border-mid)] bg-[var(--surface-1)] px-4 py-1.5 text-[0.78rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
            >
              다시 시도
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {overLimit ? (
        <p className="shrink-0 border-t border-[var(--hairline)] px-4 py-3.5 text-center text-[0.8rem] text-[var(--ink-dim)]">
          이 방의 대화가 너무 길어요. 새 방에서 이어가 주세요.
        </p>
      ) : (
        <ChatComposer disabled={isSending} onSend={handleSend} />
      )}
    </AppFrame>
  );
}
