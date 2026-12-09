import type { NewPriceSeen, PriceSeen } from "@/model/game/price-seen";
import type { priceSeen } from "@/persistence/sql/game/price-seen";

type PriceSeenRow = typeof priceSeen.$inferSelect;
type NewPriceSeenRow = typeof priceSeen.$inferInsert;

export function toPriceSeen(row: PriceSeenRow, storeName: string): PriceSeen {
  return {
    id: row.id,
    storeId: row.storeId,
    storeName,
    url: row.url,
    price: row.price,
    currency: row.currency,
    seenOn: row.seenOn,
    addedAt: row.createdAt.toISOString(),
  };
}

export function toPriceSeenValues(value: NewPriceSeen) {
  return {
    storeId: value.storeId,
    url: value.url,
    price: value.price,
    currency: value.currency,
    seenOn: value.seenOn,
  };
}

export function toNewPriceSeenRow(userId: string, libraryGameId: string, value: NewPriceSeen): NewPriceSeenRow {
  return { ...toPriceSeenValues(value), userId, libraryGameId };
}
