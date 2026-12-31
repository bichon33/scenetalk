"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SearchBox } from "@/components/ui/SearchBox";
import { createRoom } from "@/lib/room-store";

export function MovieSearchForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || isCreating) return;

    setIsCreating(true);
    try {
      const res = await fetch(`/api/movie-lookup?title=${encodeURIComponent(trimmed)}`);
      const lookup = res.ok
        ? await res.json()
        : { title: trimmed, director: "", genre: "", overviewCast: "", posterUrl: "" };
      const room = createRoom({
        title: lookup.title || trimmed,
        director: lookup.director,
        genre: lookup.genre,
        overviewCast: lookup.overviewCast,
        posterUrl: lookup.posterUrl,
      });
      router.push(`/room/${room.id}`);
    } catch {
      // Lookup failed entirely — still create the room with just the title typed.
      const room = createRoom({ title: trimmed });
      router.push(`/room/${room.id}`);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <SearchBox
        variant="lg"
        name="query"
        placeholder={isCreating ? "영화를 찾고 있어요..." : "무슨 영화 이야기할까요?"}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={isCreating}
        autoFocus
      />
    </form>
  );
}
