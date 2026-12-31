/**
 * Hardcoded zero-config default models, per provider — used only when
 * LLM_MODEL / LLM_CHAT_MODEL / LLM_ANALYZE_MODEL are not set.
 *
 * Gemini: attempted to confirm, from an official reachable Google source, which
 * model is currently usable on the Gemini API free tier (checked 2026-12-31).
 * ai.google.dev (docs/pricing, docs/rate-limits) and blog.google could not be
 * reached from this environment (DNS failures), and a Wayback Machine mirror
 * was refused by the fetch tool. Web search turned up conflicting cached
 * snapshots of the pricing page — different Flash model generations
 * (3.5 / 3.6 / 3.8) with different free/paid pricing windows depending on the
 * snapshot's date/language — and the live Vertex AI pricing page (the one
 * official page that did load) lists no free per-token tier for any Gemini
 * model, only unrelated free grounding-query quotas. No single model could be
 * confirmed as "currently free-tier" with confidence.
 *
 * Per instruction, no model ID is guessed here. GEMINI_DEFAULT_MODEL stays
 * null, which makes LLM_MODEL (or LLM_CHAT_MODEL / LLM_ANALYZE_MODEL)
 * mandatory for the gemini provider too, exactly like anthropic and
 * openai_compatible. Fill this in once a reachable official source confirms
 * a model, citing the source URL and date in this comment.
 */
export const GEMINI_DEFAULT_MODEL: string | null = null;
