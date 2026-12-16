import type { EpicPromotion } from "@/model/notification/epic-free";

import type { EpicElementDto, EpicPageMappingDto } from "./dto/epic-dto";

const STORE_PAGE_BASE = "https://store.epicgames.com/p/";
/** La página de los gratis: donde está el juego cuando Epic no trae la suya. */
export const FREE_GAMES_PAGE = "https://store.epicgames.com/free-games";
const PRODUCT_HOME = "productHome";

function productHomeSlug(mappings: readonly EpicPageMappingDto[] | null | undefined): string | null {
  return mappings?.find((mapping) => mapping.pageType === PRODUCT_HOME && mapping.pageSlug !== "")?.pageSlug ?? null;
}

// El «Mystery Game» sin revelar trae el texto "[]" como productSlug (respuesta real del 15 dic 2026).
const EMPTY_SLUGS: readonly string[] = ["", "[]"];

function productSlugOf(value: unknown): string | null {
  return typeof value === "string" && !EMPTY_SLUGS.includes(value) ? value : null;
}

/** El `pageSlug` de `productHome`, si no el `productSlug`; `urlSlug` no sirve (`09` design.md §Context). */
export function storeUrlOf(dto: EpicElementDto): string {
  const slug = productHomeSlug(dto.offerMappings) ?? productHomeSlug(dto.catalogNs?.mappings) ?? productSlugOf(dto.productSlug);
  return slug ? `${STORE_PAGE_BASE}${encodeURIComponent(slug)}` : FREE_GAMES_PAGE;
}

// cdn1.epicgames.com/offer/<namespace>/…: en los gratis de fiestas, el único rastro del catálogo del juego.
const OFFER_IMAGE = /^https:\/\/cdn1\.epicgames\.com\/offer\/([0-9a-f]{32})\//i;

function imageNamespacesOf(dto: EpicElementDto): readonly string[] {
  const namespaces = (dto.keyImages ?? []).flatMap((image) => OFFER_IMAGE.exec(image.url)?.[1]?.toLowerCase() ?? []);
  return [...new Set(namespaces)];
}

export function toEpicPromotion(dto: EpicElementDto): EpicPromotion {
  return {
    offerId: dto.id,
    namespace: dto.namespace,
    itemIds: (dto.items ?? []).map((item) => item.id),
    imageNamespaces: imageNamespacesOf(dto),
    title: dto.title,
    offerType: dto.offerType,
    storeUrl: storeUrlOf(dto),
    promotions: (dto.promotions?.promotionalOffers ?? []).flatMap((group) =>
      group.promotionalOffers.map((window) => ({
        startsAt: window.startDate,
        endsAt: window.endDate,
        paidPercentage: window.discountSetting.discountPercentage,
      })),
    ),
  };
}
