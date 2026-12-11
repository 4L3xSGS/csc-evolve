import "server-only";
import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse, type NextRequest } from "next/server";

/** CI-only deterministic Auth0 session. Never enabled by a public request. */
const isolatedCiMock = !process.env.VERCEL && process.env.CI === "true" &&
  process.env.EVOLVE_CI_AUTH0_MOCK === "true" &&
  process.env.EVOLVE_CI_ISOLATED_PG16 === "true";
export const auth0 = isolatedCiMock
  ? ({
      getSession: async () => ({user:{sub:"auth0|evolve-a"}}),
      middleware: async (request: NextRequest) => {
        // Only the isolated runner's local browser can pass the mock middleware.
        if (process.env.VERCEL || !/^https?:\/\/127\.0\.0\.1:\d+$/.test(process.env.APP_BASE_URL ?? "") ||
            !/^127\.0\.0\.1:\d+$/.test(request.headers.get("host") ?? ""))
          return new NextResponse("Isolated browser unavailable",{status:503});
        return NextResponse.next();
      },
    } as unknown as Auth0Client)
  : new Auth0Client({signInReturnToPath:"/workspace"});
