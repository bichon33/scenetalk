import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/** Raw (unfilled) system prompt templates, for the settings page's prompt viewer. */
export async function GET() {
  const [chat, analyze] = await Promise.all([
    readFile(path.join(process.cwd(), "prompts", "chat_system.txt"), "utf-8"),
    readFile(path.join(process.cwd(), "prompts", "analyze_system.txt"), "utf-8"),
  ]);
  return NextResponse.json({ chat, analyze });
}
