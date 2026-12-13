"use client";

import { useTranslations } from "next-intl";

import { ReviewEditor } from "@/components/game/ReviewEditor";
import { Toast } from "@/components/ui/Toast";
import { useConnectivity } from "@/hooks/use-connectivity";
import { useServerAction } from "@/hooks/use-server-action";
import { useToast } from "@/hooks/use-toast";

import { saveReviewAction } from "./actions";

type ReviewSectionProps = Readonly<{ gameId: string; review: string | null }>;

/** Guarda la reseña y lo dice: «Reseña guardada» o, si quedó vacía, «Reseña borrada» (`07` design.md §9). */
export function ReviewSection({ gameId, review }: ReviewSectionProps) {
  const t = useTranslations("game.review");
  const { canSave } = useConnectivity();
  const save = useServerAction(saveReviewAction);
  const toast = useToast();

  async function saveReview(text: string): Promise<void> {
    const result = await save.run(gameId, text);

    if (result.ok) {
      toast.show(result.data === "saved" ? t("saved") : t("cleared"));
    }
  }

  return (
    <>
      {/* La clave lleva la reseña guardada: cuando vuelve del servidor, el campo arranca de nuevo con ella. */}
      <ReviewEditor
        key={review ?? ""}
        review={review}
        pending={save.pending}
        errorMessage={save.errorMessage}
        onSave={(text) => void saveReview(text)}
        disabled={!canSave}
      />
      <Toast message={toast.message} onExpire={toast.clear} />
    </>
  );
}
