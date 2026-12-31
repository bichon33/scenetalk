"use client";

import { useState } from "react";
import { SendIcon } from "@/components/icons";

const MAX_MESSAGE_LENGTH = 1000;

export function ChatComposer({
  disabled,
  onSend,
}: {
  disabled: boolean;
  onSend: (text: string) => void;
}) {
  const [value, setValue] = useState("");

  const canSend = !disabled && value.trim().length > 0;

  const handleSend = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
  };

  return (
    <div className="flex shrink-0 items-end gap-2 border-t border-[var(--hairline)] px-4 py-3">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
        rows={1}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="메시지를 입력하세요"
        disabled={disabled}
        className="max-h-28 min-h-[42px] flex-1 resize-none rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-2.5 text-[0.9rem] text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]/60"
      />
      <button
        type="button"
        onClick={handleSend}
        disabled={!canSend}
        aria-label="보내기"
        className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--accent-line)] text-[var(--bg)] transition-opacity disabled:opacity-35"
      >
        <SendIcon width={16} height={16} />
      </button>
    </div>
  );
}
