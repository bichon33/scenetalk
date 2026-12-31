"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MenuIcon, MonitorIcon, MoonIcon, RoomsIcon, SettingsIcon, SunIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/IconButton";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useTheme, type ThemeMode } from "@/lib/theme";

const themeOptions: { value: ThemeMode; label: ReactNode; "aria-label": string }[] = [
  { value: "system", label: <MonitorIcon width={13} height={13} />, "aria-label": "시스템 설정 따르기" },
  { value: "light", label: <SunIcon width={13} height={13} />, "aria-label": "라이트 모드" },
  { value: "dark", label: <MoonIcon width={13} height={13} />, "aria-label": "다크 모드" },
];

export function MenuDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { mode, setMode } = useTheme();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <div ref={ref} className="absolute top-7 right-8 z-20">
      <IconButton size={40} aria-label="메뉴" onClick={() => setOpen((v) => !v)}>
        <MenuIcon />
      </IconButton>

      {open && (
        <div className="absolute top-[46px] right-0 w-[240px] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg)] p-2 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)]">
          <Link
            href="/rooms"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-[0.9rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <RoomsIcon className="shrink-0 text-[var(--accent-line)]" />
            내 방 목록
          </Link>

          <div className="flex items-center justify-between gap-3 rounded-[10px] px-3.5 py-3">
            <span className="text-[0.9rem] text-[var(--ink)]">테마</span>
            <SegmentedControl value={mode} onChange={setMode} options={themeOptions} />
          </div>

          <div className="my-1.5 mx-1 h-px bg-[var(--border-soft)]" />

          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-[0.9rem] text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <SettingsIcon className="shrink-0 text-[var(--accent-line)]" />
            설정
          </Link>
        </div>
      )}
    </div>
  );
}
