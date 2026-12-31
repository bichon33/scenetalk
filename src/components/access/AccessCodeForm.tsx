"use client";

import { useState, type FormEvent } from "react";

export function AccessCodeForm() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/access", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "접근 코드가 올바르지 않아요.");
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next") || "/";
      window.location.href = next;
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-[360px] flex-col gap-3">
      <input
        type="password"
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="접근 코드"
        className="w-full rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] px-6 py-3.5 text-center text-[0.95rem] text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]/60"
      />
      {error && <p className="text-center text-[0.82rem] text-[var(--danger)]">{error}</p>}
      <button
        type="submit"
        disabled={!code.trim() || isSubmitting}
        className="w-full rounded-full bg-[var(--accent-line)] px-6 py-3.5 text-[0.95rem] font-medium text-[var(--bg)] transition-opacity disabled:opacity-50"
      >
        {isSubmitting ? "확인하는 중이에요..." : "확인"}
      </button>
    </form>
  );
}
