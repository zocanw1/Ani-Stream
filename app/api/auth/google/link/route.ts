import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(
      new URL("/login", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }
  const url = new URL(request.url);
  const next = url.searchParams.get("next") || "/account";
  return NextResponse.redirect(
    new URL(
      `/api/auth/google?mode=link&next=${encodeURIComponent(next)}`,
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    ),
  );
}
