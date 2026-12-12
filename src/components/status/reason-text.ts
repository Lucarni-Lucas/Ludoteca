import { useTranslations } from "next-intl";

import { hasDefaultReasonName, type Reason } from "@/model/status/reason";

type DefaultKey = Parameters<ReturnType<typeof useTranslations<"reasons.defaults">>>[0];

/** El nombre que ve el usuario: el por defecto de su idioma si no lo renombró, o el suyo tal cual. */
export function reasonName(
  reason: Pick<Reason, "name" | "systemKey">,
  t: ReturnType<typeof useTranslations<"reasons">>,
): string {
  return hasDefaultReasonName(reason) ? t(`defaults.${reason.systemKey as DefaultKey}`) : reason.name;
}

export function useReasonText() {
  const t = useTranslations("reasons");

  return { name: (reason: Pick<Reason, "name" | "systemKey">): string => reasonName(reason, t) };
}
