/**
 * Browser-only scratch copies of the system prompts, so the settings page's
 * prompt editor can be experimented with without touching the real prompt
 * files. Only ever read by the client (RoomChatView/handleAnalyze) and only
 * sent to the server as `systemOverride`, which the server ignores unless
 * ALLOW_PROMPT_OVERRIDE=1.
 */

const STORAGE_KEY = "scenunion-prompt-overrides";

export type PromptPurpose = "chat" | "analyze";
export type PromptOverrides = Partial<Record<PromptPurpose, string>>;

function read(): PromptOverrides {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function write(overrides: PromptOverrides): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage errors — the override just won't persist this session
  }
}

export function getPromptOverrides(): PromptOverrides {
  return read();
}

export function setPromptOverride(purpose: PromptPurpose, value: string): void {
  write({ ...read(), [purpose]: value });
}

export function clearPromptOverride(purpose: PromptPurpose): void {
  const current = read();
  delete current[purpose];
  write(current);
}
