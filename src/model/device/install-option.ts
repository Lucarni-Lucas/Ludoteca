/** Qué ofrece Ajustes para instalar la app (`08` design.md §12). */
export type InstallOption = "installed" | "prompt" | "iosSteps" | "unsupported";

export type InstallContext = Readonly<{
  /** Abierta desde la app instalada. */
  standalone: boolean;
  ios: boolean;
  /** El navegador mandó `beforeinstallprompt` y está guardado. */
  canPrompt: boolean;
}>;

export function installOption({ standalone, ios, canPrompt }: InstallContext): InstallOption {
  if (standalone) {
    return "installed";
  }

  if (canPrompt) {
    return "prompt";
  }

  return ios ? "iosSteps" : "unsupported";
}

const APPLE_MOBILE = /\b(iPhone|iPad|iPod)\b/;
const MAC = /\bMacintosh\b/;

/** Un iPad con Safari se presenta como una Mac: lo delata la pantalla táctil, que ninguna Mac tiene. */
export function isAppleMobile({ userAgent, maxTouchPoints }: Readonly<{ userAgent: string; maxTouchPoints: number }>): boolean {
  return APPLE_MOBILE.test(userAgent) || (MAC.test(userAgent) && maxTouchPoints > 1);
}
