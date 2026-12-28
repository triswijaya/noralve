import { NextResponse, type NextRequest } from "next/server";
import { apiUrl } from "@/lib/api";

// The browser only talks to the storefront. Requests to /api go on to the backend.
export function proxy({ nextUrl }: NextRequest) {
  return NextResponse.rewrite(new URL(nextUrl.pathname + nextUrl.search, apiUrl()));
}

export const config = { matcher: "/api/:path*" };
