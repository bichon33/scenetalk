import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_CODE_COOKIE, isAccessCodeEnabled, verifyAccessCode } from "@/lib/access-code";

/**
 * App-wide access-code gate (APP_ACCESS_CODE). Entirely inert when the env
 * var is unset. Page requests without a valid cookie are redirected to
 * /access; API requests get a 401 JSON body instead of a redirect, since
 * fetch() callers can't follow a page redirect usefully.
 */
export function proxy(request: NextRequest) {
  if (!isAccessCodeEnabled()) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/access" || pathname === "/api/access") return NextResponse.next();

  const cookieValue = request.cookies.get(ACCESS_CODE_COOKIE)?.value;
  if (verifyAccessCode(cookieValue)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "접근 코드가 필요해요." }, { status: 401 });
  }

  const url = new URL("/access", request.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
