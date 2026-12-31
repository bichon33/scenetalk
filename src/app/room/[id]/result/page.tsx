"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";

const RoomResultView = dynamic(
  () => import("@/components/room-chat/RoomResultView").then((m) => m.RoomResultView),
  { ssr: false },
);

export default function RoomResultPage() {
  const params = useParams<{ id: string }>();
  return <RoomResultView key={params.id} roomId={params.id} />;
}
