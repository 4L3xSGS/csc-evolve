/** Validate the authenticated organization's discovery response without trusting browser claims. */
export type AuthorizedOrganization = { id: string; name: string };
export type OrganizationDiscovery = { items: AuthorizedOrganization[] };

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function isOrganizationDiscovery(value: unknown): value is OrganizationDiscovery {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const items = (value as Record<string, unknown>).items;
  if (!Array.isArray(items) || items.length > 100) return false;
  const seen = new Set<string>();
  return items.every((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const entry = item as Record<string, unknown>;
    if (typeof entry.id !== "string" || !uuid.test(entry.id) ||
        typeof entry.name !== "string" || !entry.name.trim() || entry.name.length > 256) return false;
    const key = entry.id.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
