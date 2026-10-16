/** Shared, dependency-free contract for backend inventory records. */
export type ProcessKind = "macroprocess" | "process" | "subprocess";
export type ProcessItem = { id: string; code: string; name: string; kind: ProcessKind; status: string };
export type ProcessInventory = { items: ProcessItem[] };
const kinds: readonly string[] = ["macroprocess", "process", "subprocess"];
export function isProcessInventory(value: unknown): value is ProcessInventory {
  if (!value || typeof value !== "object" || !("items" in value)) return false;
  const items = (value as {items?:unknown}).items;
  return Array.isArray(items) && items.every(item => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    return typeof record.id === "string" && record.id.length > 0 &&
      typeof record.code === "string" && record.code.length > 0 &&
      typeof record.name === "string" && record.name.trim().length > 0 &&
      typeof record.status === "string" && kinds.includes(String(record.kind));
  });
}
