import { z } from "zod";

/** «No avisar por ninguno» manda todos los juegos del aviso: más que esto no es una biblioteca de una persona. */
export const MAX_DUPLICATE_WARNING_IDS = 500;

export const stopDuplicateWarningSchema = z.array(z.uuid()).min(1).max(MAX_DUPLICATE_WARNING_IDS);
