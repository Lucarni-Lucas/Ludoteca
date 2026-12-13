// Los usan el service worker, que guarda las portadas, y el cierre de sesión, que las borra (`08` design.md §4 y §11).
export const COVERS_CACHE = "covers";
export const OTHER_COVERS_CACHE = "covers-other";

export const COVER_CACHES: readonly string[] = [COVERS_CACHE, OTHER_COVERS_CACHE];
