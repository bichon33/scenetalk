import type { ChatMeta } from "@/lib/room-store";

/**
 * Operates purely on the final text string, so it works the same regardless
 * of which provider produced it — no per-adapter parsing needed. Case- and
 * whitespace-tolerant since different models format the trailing tag
 * slightly differently.
 */
const META_TAG_RE = /<meta>([\s\S]*?)<\/meta>\s*$/i;

export function defaultMeta(): ChatMeta {
  return { ready: false, depth: 0, covered: [], ended: false };
}

export function parseReplyAndMeta(raw: string): { reply: string; meta: ChatMeta } {
  const match = raw.match(META_TAG_RE);
  if (!match) {
    return { reply: raw.trim(), meta: defaultMeta() };
  }
  const reply = raw.slice(0, match.index).trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    const meta: ChatMeta = {
      ready: Boolean(parsed.ready),
      depth: typeof parsed.depth === "number" ? parsed.depth : 0,
      covered: Array.isArray(parsed.covered) ? parsed.covered : [],
      ended: Boolean(parsed.ended),
    };
    return { reply, meta };
  } catch {
    return { reply, meta: defaultMeta() };
  }
}

/** Strips a ```json fenced block if the model wrapped its JSON in one. */
export function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return (fenced ? fenced[1] : raw).trim();
}
