"use client";

import dynamic from "next/dynamic";
import { AppFrame } from "@/components/layout/AppFrame";
import { ScreenHeader } from "@/components/layout/ScreenHeader";

const RoomListInner = dynamic(
  () => import("@/components/rooms/RoomListInner").then((m) => m.RoomListInner),
  { ssr: false },
);

export default function RoomsPage() {
  return (
    <AppFrame>
      <ScreenHeader title="내 방 목록" backHref="/" />
      <RoomListInner />
    </AppFrame>
  );
}
