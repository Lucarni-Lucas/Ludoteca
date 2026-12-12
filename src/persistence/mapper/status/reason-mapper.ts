import type { NewReason, Reason } from "@/model/status/reason";
import type { reason } from "@/persistence/sql/status/reason";

type ReasonRow = typeof reason.$inferSelect;
type NewReasonRow = typeof reason.$inferInsert;

export function toReason(row: ReasonRow): Reason {
  return { id: row.id, name: row.name, position: row.position, systemKey: row.systemKey };
}

export function toNewReasonRow(userId: string, value: NewReason): NewReasonRow {
  return { userId, name: value.name, position: value.position, systemKey: value.systemKey };
}
