import { NextResponse } from "next/server";
import { lookupMovie } from "@/lib/tmdb";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") ?? "";
  const result = await lookupMovie(title);
  return NextResponse.json(result);
}
