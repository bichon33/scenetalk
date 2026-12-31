"use client";

import dynamic from "next/dynamic";

/**
 * localStorage-backed, client-only data with nothing to server-render —
 * see RoomChatView.tsx for the full reasoning on this pattern. page.tsx
 * (the importer) is a Server Component, so the dynamic(ssr:false) call
 * has to live in a "use client" file of its own.
 */
export const RecentRooms = dynamic(
  () => import("@/components/home/RecentRoomsInner").then((m) => m.RecentRoomsInner),
  { ssr: false },
);
