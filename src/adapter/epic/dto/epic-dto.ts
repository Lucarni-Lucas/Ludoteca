import { z } from "zod";

// Solo lo que se usa, con la forma de la respuesta real del 15 dic 2026 (`09` design.md §Context).

const promotionWindowSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  // El porcentaje que se paga: 0 es gratis.
  discountSetting: z.object({ discountPercentage: z.number() }),
});

const promotionGroupSchema = z.object({ promotionalOffers: z.array(promotionWindowSchema) });

const pageMappingSchema = z.object({ pageSlug: z.string(), pageType: z.string() });

export const epicElementSchema = z.object({
  title: z.string(),
  id: z.string(),
  namespace: z.string(),
  offerType: z.string(),
  items: z.array(z.object({ id: z.string() })).nullish(),
  keyImages: z.array(z.object({ url: z.string() })).nullish(),
  // Viene como texto, `null` o el texto "[]" (el «Mystery Game» todavía sin revelar): el mapper decide.
  productSlug: z.unknown(),
  offerMappings: z.array(pageMappingSchema).nullish(),
  catalogNs: z.object({ mappings: z.array(pageMappingSchema).nullish() }).nullish(),
  promotions: z.object({ promotionalOffers: z.array(promotionGroupSchema) }).nullish(),
});

/** Cada elemento se valida aparte: uno con otra forma se descarta sin tirar abajo los demás. */
export const epicResponseSchema = z.object({
  data: z.object({
    Catalog: z.object({
      searchStore: z.object({ elements: z.array(z.unknown()) }),
    }),
  }),
});

export type EpicElementDto = z.infer<typeof epicElementSchema>;
export type EpicPageMappingDto = z.infer<typeof pageMappingSchema>;
