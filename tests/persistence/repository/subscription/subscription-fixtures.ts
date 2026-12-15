import { eq } from "drizzle-orm";

import type { Copy } from "@/model/copy/copy";
import type { NewSubscription } from "@/model/subscription/subscription";
import { copy } from "@/persistence/sql/copy/copy";

import type { TestDatabase } from "../../pglite";
import { entry, igdbData, type Repositories, seedStatuses } from "../game/game-fixtures";

export const GAME_PASS: Extract<NewSubscription, { kind: "renewing" }> = {
  kind: "renewing",
  name: "Game Pass",
  price: 1000,
  currency: "ARS",
  periodMonths: 1,
  nextChargeOn: "2025-11-18",
  billingDay: 18,
  startedOn: "2025-01-18",
};

export const UBISOFT: Extract<NewSubscription, { kind: "prepaid" }> = {
  kind: "prepaid",
  name: "Ubisoft+",
  description: "1 mes de regalo",
  startedOn: "2025-10-23",
  expiresOn: "2025-11-22",
};

let nextIgdbId = 5000;

/** Un juego con una copia Suscripción de la tienda Game Pass, vinculada o no a una suscripción. */
export async function addSubscriptionCopy(
  database: TestDatabase,
  repositories: Repositories,
  userId: string,
  title: string,
  subscriptionId: string | null,
): Promise<Readonly<{ gameId: string; copy: Copy }>> {
  const statuses = await repositories.statuses.listByUser(userId);
  const ready = statuses.length > 0 ? statuses : await seedStatuses(repositories, userId);
  nextIgdbId += 1;
  const { gameId } = await repositories.games.addIgdbGame(userId, igdbData(nextIgdbId, title), entry(ready));
  const gamePass = (await repositories.stores.listAvailable(userId)).find(({ slug }) => slug === "game-pass");
  await repositories.copies.addCopy(userId, gameId, {
    storeId: gamePass?.id ?? "",
    kind: "subscription",
    acquiredOn: null,
    familyOwner: null,
  });
  const game = await repositories.games.findById(userId, gameId);
  const added = game?.copies[0];

  if (!added) {
    throw new Error("La copia de prueba no se guardó");
  }

  await database.db.update(copy).set({ subscriptionId }).where(eq(copy.id, added.id));
  return { gameId, copy: added };
}

export async function copyRow(database: TestDatabase, copyId: string) {
  const [row] = await database.db.select().from(copy).where(eq(copy.id, copyId));
  return row;
}
