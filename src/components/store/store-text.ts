import { useTranslations } from "next-intl";

import { useDateFormat } from "@/i18n/dates";
import type { RelativeAge } from "@/model/store/relative-age";
import type { StoreCard } from "@/model/store/stores-overview";

/** Cuántos títulos se nombran en un aviso; los demás se cuentan («y 2 más»). */
export const TITLES_SHOWN = 3;

const LIST_SEPARATOR = ", ";

/** Las siglas de la tarjeta, como en el diseño; una tienda propia usa sus dos primeras letras. */
const ABBREVIATIONS: Readonly<Record<string, string>> = {
  steam: "ST",
  "epic-games": "EP",
  gog: "GOG",
  "microsoft-store": "MS",
  "nintendo-switch": "SW",
  "itch-io": "IO",
  playstation: "PS",
  "ea-app": "EA",
  "ubisoft-connect": "UB",
  "battle-net": "BN",
  "amazon-games": "AG",
};
const OWN_ABBREVIATION_LENGTH = 2;

export function storeAbbreviation(store: Readonly<{ name: string; slug: string }>): string {
  return ABBREVIATIONS[store.slug] ?? store.name.slice(0, OWN_ABBREVIATION_LENGTH).toUpperCase();
}

/** Pone en palabras lo que el modelo decide de cada tienda; los nombres de tiendas y juegos van tal cual. */
export function useStoreText() {
  const t = useTranslations("stores");
  const dates = useDateFormat();

  function titlesWithMore(shown: readonly string[], more: number): string {
    const listed = shown.join(LIST_SEPARATOR);
    return more > 0 ? t("list.more", { titles: listed, count: more }) : listed;
  }

  function age(value: RelativeAge | null): string {
    if (value === null) {
      return t("when.never");
    }

    switch (value.kind) {
      case "moment":
        return t("when.moment");
      case "minutes":
        return t("when.minutes", { count: value.value });
      case "hours":
        return t("when.hours", { count: value.value });
      case "yesterday":
        return t("when.yesterday");
      case "date":
        return t("when.date", { date: dates.dayMonth(value.date) });
    }
  }

  return {
    games(count: number): string {
      return t("games", { count });
    },

    via(card: StoreCard): string {
      return t(`via.${card.via}`);
    },

    /** Cuándo llegó lo último: la sincronización se pasa aparte, porque solo la sabe la tarjeta de Steam. */
    when(card: StoreCard, lastSynced: RelativeAge | null = null): string {
      if (card.via === "account") {
        return age(lastSynced);
      }

      return card.lastImportedOn === null ? t("when.manual") : t("when.imported", { date: dates.dayMonth(card.lastImportedOn) });
    },

    /** «Celeste, Hades, Inside y 2 más». */
    titles(titles: readonly string[]): string {
      return titlesWithMore(titles.slice(0, TITLES_SHOWN), Math.max(titles.length - TITLES_SHOWN, 0));
    },

    titlesWithMore,
  };
}
