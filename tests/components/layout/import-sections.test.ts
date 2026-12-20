import { describe, expect, it } from "vitest";

import { isSettingsPath, sectionForPath } from "@/components/layout/sections";

describe("/import en la navegación", () => {
  it.each(["/import", "/import/revision", "/import/guide/playnite", "/import/guide/ign"])("%s marca la sección Importar", (pathname) => {
    const path = pathname;

    const section = sectionForPath(path);

    expect(section).toBe("import");
  });

  it.each(["/import", "/import/guide/ign"])("%s no es Ajustes", (pathname) => {
    const path = pathname;

    const settings = isSettingsPath(path);

    expect(settings).toBe(false);
  });

  it("una ruta que solo empieza igual no es Importar", () => {
    const path = "/importados";

    const section = sectionForPath(path);

    expect(section).toBeNull();
  });
});
