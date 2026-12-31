import Image from "next/image";
import type { ChatMessage } from "@/lib/room-store";

function AiAvatar() {
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center">
      <Image src="/brand/scenunion-icon.png" alt="" width={620} height={952} className="h-full w-auto object-contain" />
    </div>
  );
}

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <p className="max-w-[78%] rounded-2xl rounded-br-sm bg-[var(--accent-line)] px-4 py-2.5 text-[0.9rem] whitespace-pre-wrap text-[var(--bg)]">
          {message.content}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-end gap-2">
      <AiAvatar />
      <p className="max-w-[78%] rounded-2xl rounded-bl-sm border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-2.5 text-[0.9rem] whitespace-pre-wrap text-[var(--ink)]">
        {message.content}
      </p>
    </div>
  );
}

export function ChatTypingBubble() {
  return (
    <div className="flex items-end gap-2">
      <AiAvatar />
      <p className="rounded-2xl rounded-bl-sm border border-[var(--border-soft)] bg-[var(--surface-1)] px-4 py-2.5 text-[0.9rem] text-[var(--ink-dim)]">
        ...
      </p>
    </div>
  );
}
