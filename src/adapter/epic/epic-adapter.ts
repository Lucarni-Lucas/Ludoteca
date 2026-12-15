import type { EpicEnv } from "@/config/env";
import type { EpicPromotion } from "@/model/notification/epic-free";
import { logger } from "@/shared/logger";

import { epicElementSchema, epicResponseSchema } from "./dto/epic-dto";
import { toEpicPromotion } from "./epic-mapper";
import { EpicUnavailableError } from "./errors";

const DEFAULT_TIMEOUT_MS = 8000;
// La app es de una persona en Argentina, y las promociones de Epic casi siempre son mundiales (`09` design.md §9).
const QUERY = { locale: "en-US", country: "AR", allowCountries: "AR" } as const;

export type EpicAdapter = Readonly<{
  /** Los juegos con promociones vigentes y próximas: qué está gratis lo decide el modelo. */
  listPromotions(): Promise<readonly EpicPromotion[]>;
}>;

type EpicAdapterDependencies = Readonly<{
  getEnv: () => EpicEnv;
  timeoutMs?: number;
}>;

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "desconocido";
}

export function createEpicAdapter({ getEnv, timeoutMs = DEFAULT_TIMEOUT_MS }: EpicAdapterDependencies): EpicAdapter {
  async function fetchJson(): Promise<unknown> {
    const url = new URL(getEnv().EPIC_FREE_GAMES_URL);

    for (const [name, value] of Object.entries(QUERY)) {
      url.searchParams.set(name, value);
    }

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });

      if (!response.ok) {
        logger.warn("Epic respondió con error", { status: response.status });
        throw new EpicUnavailableError();
      }

      return await response.json();
    } catch (error) {
      if (error instanceof EpicUnavailableError) {
        throw error;
      }

      logger.warn("Falló el pedido a Epic", { errorName: errorName(error) });
      throw new EpicUnavailableError();
    }
  }

  return {
    async listPromotions() {
      const parsed = epicResponseSchema.safeParse(await fetchJson());

      if (!parsed.success) {
        logger.warn("Epic respondió con una forma inesperada");
        throw new EpicUnavailableError();
      }

      const elements = parsed.data.data.Catalog.searchStore.elements.map((element) => epicElementSchema.safeParse(element));
      const discarded = elements.filter((element) => !element.success).length;

      if (discarded > 0) {
        logger.warn("Epic trajo juegos con otra forma", { discarded });
      }

      return elements.flatMap((element) => (element.success ? [toEpicPromotion(element.data)] : []));
    },
  };
}
