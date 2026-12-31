"use client";

import dynamic from "next/dynamic";
import { AppFrame } from "@/components/layout/AppFrame";
import { ScreenHeader } from "@/components/layout/ScreenHeader";

const SettingsView = dynamic(() => import("@/components/settings/SettingsView").then((m) => m.SettingsView), {
  ssr: false,
});

export default function SettingsPage() {
  return (
    <AppFrame>
      <ScreenHeader title="설정" backHref="/" />
      <SettingsView />
    </AppFrame>
  );
}
