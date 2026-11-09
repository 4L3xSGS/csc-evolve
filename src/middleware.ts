import { NextResponse, type NextRequest } from "next/server";

/** Public demo stays available until Auth0 has been provisioned. Fail closed on protected paths. */
export function isAuth0Configured() {
  return Boolean(
    process.env.AUTH0_DOMAIN &&
    process.env.AUTH0_CLIENT_ID &&
    process.env.AUTH0_CLIENT_SECRET &&
    process.env.AUTH0_SECRET &&
    process.env.APP_BASE_URL
  );
}

export async function middleware(request: NextRequest) {
  // CI-only browser rendering of the workspace; never enabled in production or for APIs.\n  if (process.env.NODE_ENV === "development" && process.env.CI === "true" &&\n      process.env.EVOLVE_BROWSER_TEST_MODE === "true" && request.method === "GET" &&\n      request.nextUrl.pathname === "/workspace/ciclo") return NextResponse.next();\n  if (!isAuth0Configured()) {
    if (request.nextUrl.pathname.startsWith("/auth/") ||
        request.nextUrl.pathname === "/workspace" ||
        request.nextUrl.pathname.startsWith("/workspace/")) {
      return new NextResponse("EVOLVE authentication is not configured", {
        status: 503,
        headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    return NextResponse.next();
  }
  // Import SDK only when all required settings exist; otherwise constructor can crash Edge.
  const { auth0 } = await import("@/lib/auth0");
  return auth0.middleware(request);
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
