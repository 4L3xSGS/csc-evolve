import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";

export const dynamic = "force-dynamic";

/** Server-side authentication boundary; never trust a client-side user flag. */
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  // CI-only rendering: local development and explicit browser-test flag.
  // All API writes retain their own Auth0/F1 authorization and remain disabled.
  if (process.env.NODE_ENV === "development" &&
      process.env.CI === "true" &&
      process.env.EVOLVE_BROWSER_TEST_MODE === "true") {
    return <>{children}</>;
  }
  const session = await auth0.getSession();
  if (!session?.user?.sub) redirect("/auth/login");
  return <>{children}</>;
}
