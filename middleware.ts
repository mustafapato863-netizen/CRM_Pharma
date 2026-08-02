import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const protectedPrefixes = [
  "/dashboard",
  "/products",
  "/batches",
  "/parties",
  "/stock",
  "/inventory",
  "/purchases",
  "/sales",
  "/payments",
  "/returns",
  "/ledger",
  "/reports",
  "/expiry-alerts",
  "/users",
  "/settings",
  "/backup",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (!isProtected) {
    return NextResponse.next({ request });
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  });

  if (!token) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/products/:path*",
    "/batches/:path*",
    "/parties/:path*",
    "/stock/:path*",
    "/inventory/:path*",
    "/purchases/:path*",
    "/sales/:path*",
    "/payments/:path*",
    "/returns/:path*",
    "/ledger/:path*",
    "/reports/:path*",
    "/expiry-alerts/:path*",
    "/users/:path*",
    "/settings/:path*",
    "/backup/:path*",
  ],
};
