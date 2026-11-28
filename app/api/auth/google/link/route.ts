import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", baseUrl));
  }
  const next = url.searchParams.get("next") || "/";
  return NextResponse.redirect(new URL(`/api/auth/google?mode=link&next=${encodeURIComponent(next)}`, baseUrl));
}
