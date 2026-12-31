/**
 * Chat-room storage for the AI conversation prototype. Rooms live entirely
 * in the browser's localStorage (no backend yet). Every function is safe to
 * call on the server too — they just no-op / return empty results there,
 * since `window` doesn't exist — but the real storage only works client-side.
 */

export type WatchStatus = "봤음" | "안 봤음" | "확실치 않음";

export type ChatRole = "user" | "assistant";

export type ChatMeta = {
  ready: boolean;
  depth: number;
  covered: string[];
  ended: boolean;
};

export type ChatMessage = {
  role: ChatRole;
  content: string;
  meta?: ChatMeta;
};

export type MovieInfo = {
  title: string;
  director: string;
  genre: string;
  overviewCast: string;
  posterUrl: string;
};

export type AnalysisSignal = {
  level: "상" | "중" | "하" | "근거 없음";
  evidence: string;
};

export type AnalysisResult = {
  movie: string;
  persona: string;
  persona_reason: string;
  strength: string;
  weakness: string;
  keywords: string[];
  depth_percent: number;
  angles_covered: string[];
  signals: {
    term: AnalysisSignal;
    comparison: AnalysisSignal;
    structure: AnalysisSignal;
    context: AnalysisSignal;
  };
  confidence: "상" | "중" | "하";
  /** Which LLM produced this analysis — shown in the result page's dev-detail section. */
  provider?: string;
  model?: string;
};

export type Room = {
  id: string;
  movie: MovieInfo;
  watchStatus: WatchStatus;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  latestMeta: ChatMeta | null;
  analysis: AnalysisResult | null;
  /** Provider/model used for the most recent chat turn in this room. */
  provider?: string;
  model?: string;
};

const STORAGE_KEY = "scenunion-rooms";

function readRooms(): Room[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRooms(rooms: Room[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // Storage full, disabled, or unavailable (private mode) — the app
    // keeps working in-memory for this render; nothing to recover here.
  }
}

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `room-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

export function getAllRooms(): Room[] {
  return readRooms().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getRoom(id: string): Room | null {
  return readRooms().find((r) => r.id === id) ?? null;
}

export function createRoom(params: {
  title: string;
  director?: string;
  genre?: string;
  overviewCast?: string;
  posterUrl?: string;
  watchStatus?: WatchStatus;
}): Room {
  const now = new Date().toISOString();
  const room: Room = {
    id: newId(),
    movie: {
      title: params.title,
      director: params.director ?? "",
      genre: params.genre ?? "",
      overviewCast: params.overviewCast ?? "",
      posterUrl: params.posterUrl ?? "",
    },
    watchStatus: params.watchStatus ?? "확실치 않음",
    createdAt: now,
    updatedAt: now,
    messages: [],
    latestMeta: null,
    analysis: null,
  };
  const rooms = readRooms();
  rooms.push(room);
  writeRooms(rooms);
  return room;
}

export function saveRoom(room: Room): void {
  const rooms = readRooms();
  const idx = rooms.findIndex((r) => r.id === room.id);
  const updated = { ...room, updatedAt: new Date().toISOString() };
  if (idx === -1) {
    rooms.push(updated);
  } else {
    rooms[idx] = updated;
  }
  writeRooms(rooms);
}

export function deleteRoom(id: string): void {
  writeRooms(readRooms().filter((r) => r.id !== id));
}

/** Clears messages/meta/analysis but keeps the room and its movie info. */
export function resetRoomMessages(id: string): Room | null {
  const room = getRoom(id);
  if (!room) return null;
  const cleared: Room = { ...room, messages: [], latestMeta: null, analysis: null };
  saveRoom(cleared);
  return cleared;
}

export function updateWatchStatus(id: string, watchStatus: WatchStatus): Room | null {
  const room = getRoom(id);
  if (!room) return null;
  const updated = { ...room, watchStatus };
  saveRoom(updated);
  return updated;
}

/** Wipes every room (used by the settings page's "모든 데이터 삭제"). */
export function deleteAllRooms(): void {
  writeRooms([]);
}
