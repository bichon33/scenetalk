import { readFile } from "node:fs/promises";
import path from "node:path";

const cache = new Map<string, string>();

async function loadPromptFile(name: "chat_system" | "analyze_system"): Promise<string> {
  const cached = cache.get(name);
  if (cached) return cached;
  const filePath = path.join(process.cwd(), "prompts", `${name}.txt`);
  const content = await readFile(filePath, "utf-8");
  cache.set(name, content);
  return content;
}

/** Replaces every {{key}} with values[key], or "없음" when the value is empty/missing. */
function fillTemplate(template: string, values: Record<string, string | undefined | null>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = values[key];
    return value && value.trim().length > 0 ? value : "없음";
  });
}

export async function renderChatSystemPrompt(values: {
  movie_title?: string;
  director?: string;
  genre?: string;
  overview_cast?: string;
  watch_status?: string;
  previous_analysis?: string;
}): Promise<string> {
  const template = await loadPromptFile("chat_system");
  return fillTemplate(template, values);
}

export async function renderAnalyzeSystemPrompt(values: {
  movie_title?: string;
  director?: string;
  genre?: string;
  watch_status?: string;
  previous_analysis?: string;
  transcript?: string;
}): Promise<string> {
  const template = await loadPromptFile("analyze_system");
  return fillTemplate(template, values);
}
