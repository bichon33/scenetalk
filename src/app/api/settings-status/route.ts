import { NextResponse } from "next/server";
import { isAccessCodeEnabled } from "@/lib/access-code";
import { getLlmStatus } from "@/lib/llm";

export async function GET() {
  const status = getLlmStatus();
  const rawProvider =
    process.env.MOCK_AI === "1" ? "mock" : process.env.LLM_PROVIDER?.trim().toLowerCase() || null;

  return NextResponse.json({
    provider: rawProvider,
    status,
    // Only ever booleans — never the key values themselves.
    keys: {
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openaiCompatible: Boolean(process.env.LLM_API_KEY),
    },
    accessCodeEnabled: isAccessCodeEnabled(),
    promptOverrideAllowed: process.env.ALLOW_PROMPT_OVERRIDE === "1",
  });
}
