/** Wire contracts for tenant-scoped initiatives. Decimal values remain strings. */
export type InitiativeStatus = "proposed" | "approved" | "in_progress" | "completed" | "cancelled";
export type InitiativeItem = {
  id: string;
  process_id: string;
  title: string;
  status: InitiativeStatus;
  expected_benefit: string | null;
  realized_benefit: string | null;
};
export type InitiativeInventory = { items: InitiativeItem[] };

const statuses: readonly string[] = ["proposed", "approved", "in_progress", "completed", "cancelled"];
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const decimalPattern = /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;

export function isInitiativeInventory(value: unknown): value is InitiativeInventory {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const items = (value as { items?: unknown }).items;
  return Array.isArray(items) && items.length <= 200 && items.every((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const x = item as Record<string, unknown>;
    return typeof x.id === "string" && uuidPattern.test(x.id) &&
      typeof x.process_id === "string" && uuidPattern.test(x.process_id) &&
      typeof x.title === "string" && x.title.trim().length >= 2 &&
      statuses.includes(String(x.status)) &&
      (x.expected_benefit === null || (typeof x.expected_benefit === "string" && decimalPattern.test(x.expected_benefit))) &&
      (x.realized_benefit === null || (typeof x.realized_benefit === "string" && decimalPattern.test(x.realized_benefit)));
  });
}
