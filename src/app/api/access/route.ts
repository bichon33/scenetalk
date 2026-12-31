import { NextResponse } from "next/server";
import { ACCESS_CODE_COOKIE, verifyAccessCode } from "@/lib/access-code";

export async function POST(request: Request) {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }

  if (!verifyAccessCode(body.code)) {
    return NextResponse.json({ error: "접근 코드가 올바르지 않아요." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ACCESS_CODE_COOKIE, body.code ?? "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
