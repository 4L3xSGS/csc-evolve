import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";

export const dynamic = "force-dynamic";

/** Server-side authentication boundary; never trust a client-side user flag. */
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await auth0.getSession();
  if (!session?.user?.sub) redirect("/auth/login");
  return <>{children}</>;
}
