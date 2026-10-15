import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Internal staging gate only. Not a substitute for OIDC or per-user RBAC. */
export async function requireStagingAccess(): Promise<boolean> {
  const secret = process.env.EVOLVE_STAGING_GATE_SECRET;
  if (!secret || secret.length < 32) return false;
  const cookieStore = await cookies();
  const received = cookieStore.get("evolve_staging_gate")?.value;
  if (!received || !/^[a-f0-9]{64}$/.test(received)) return false;
  const expected = createHmac("sha256", secret).update("EVOLVE-staging-v1").digest("hex");
  return timingSafeEqual(Buffer.from(received, "hex"), Buffer.from(expected, "hex"));
}
