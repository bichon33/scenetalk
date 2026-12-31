"use client";

import dynamic from "next/dynamic";

export const MyRoomsList = dynamic(
  () => import("@/components/home/MyRoomsListInner").then((m) => m.MyRoomsListInner),
  { ssr: false },
);
