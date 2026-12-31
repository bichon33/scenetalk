"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";

const RoomChatView = dynamic(
  () => import("@/components/room-chat/RoomChatView").then((m) => m.RoomChatView),
  { ssr: false },
);

export default function RoomChatPage() {
  const params = useParams<{ id: string }>();
  return <RoomChatView key={params.id} roomId={params.id} />;
}
