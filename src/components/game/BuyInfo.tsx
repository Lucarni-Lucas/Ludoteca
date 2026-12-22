import { useTranslations } from "next-intl";

import { CartIcon } from "@/components/ui/icons";
import { latestPriceSeen, type PriceSeen } from "@/model/game/price-seen";

import { CardNote } from "./CardNote";
import { usePriceSeenText } from "./price-seen-text";

const CART_ICON_SIZE = 14;

type BuyInfoProps = Readonly<{ title: string; prices: readonly PriceSeen[] }>;

/** El carrito de un juego que no tenés: «Dónde comprarlo: Steam · ARS 1000», lo último que anotaste. */
export function BuyInfo({ title, prices }: BuyInfoProps) {
  const t = useTranslations("game.buy");
  const tCard = useTranslations("library.card");
  const text = usePriceSeenText();
  const latest = latestPriceSeen(prices);

  if (!latest) {
    return null;
  }

  return (
    <CardNote label={tCard("buyInfo", { title })} icon={<CartIcon size={CART_ICON_SIZE} />}>
      {t("title")}: {text.short(latest)}
    </CardNote>
  );
}
