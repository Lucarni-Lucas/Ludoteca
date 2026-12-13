import { describe, expect, it } from "vitest";

import { type SwRequest, storageOriginOf, swRouteOf } from "@/app/sw-routes";

const APP_ORIGIN = "https://ludoteca.example";
const STORAGE_ORIGIN = "https://proyecto.supabase.co";

function request(url: string, overrides: Partial<SwRequest> = {}): SwRequest {
  const parsed = new URL(url);

  return {
    method: "GET",
    mode: "no-cors",
    destination: "",
    url: parsed,
    sameOrigin: parsed.origin === APP_ORIGIN,
    ...overrides,
  };
}

describe("swRouteOf", () => {
  it("manda una navegación a la red, con /offline de respaldo", () => {
    const navigation = request(`${APP_ORIGIN}/games/123`, { mode: "navigate", destination: "document" });

    const route = swRouteOf(navigation, STORAGE_ORIGIN);

    expect(route).toBe("navigation");
  });

  it("no le aplica las reglas de la app a /_next/static", () => {
    const script = request(`${APP_ORIGIN}/_next/static/chunks/app.js`, { destination: "script" });

    const route = swRouteOf(script, STORAGE_ORIGIN);

    expect(route).toBe("network");
  });

  it("guarda en covers una portada de images.igdb.com", () => {
    const cover = request("https://images.igdb.com/igdb/image/upload/t_cover_big/co1abc.jpg", {
      destination: "image",
    });

    const route = swRouteOf(cover, STORAGE_ORIGIN);

    expect(route).toBe("covers");
  });

  it("guarda en covers una portada del Storage de Supabase", () => {
    const cover = request(`${STORAGE_ORIGIN}/storage/v1/object/public/covers/usuario/hades.webp`, {
      destination: "image",
    });

    const route = swRouteOf(cover, STORAGE_ORIGIN);

    expect(route).toBe("covers");
  });

  it("guarda en covers-other una portada de otro host", () => {
    const cover = request("https://imagenes.otro-sitio.example/hades.jpg", { destination: "image" });

    const route = swRouteOf(cover, STORAGE_ORIGIN);

    expect(route).toBe("covers-other");
  });

  it("manda a covers-other una imagen del host de Supabase que no es del Storage público", () => {
    const image = request(`${STORAGE_ORIGIN}/storage/v1/object/sign/covers/hades.webp`, { destination: "image" });

    const route = swRouteOf(image, STORAGE_ORIGIN);

    expect(route).toBe("covers-other");
  });

  it("manda a covers-other una portada de Supabase si no se conoce el origen del Storage", () => {
    const cover = request(`${STORAGE_ORIGIN}/storage/v1/object/public/covers/hades.webp`, { destination: "image" });

    const route = swRouteOf(cover, null);

    expect(route).toBe("covers-other");
  });

  it("no toca /api/offline/snapshot", () => {
    const snapshot = request(`${APP_ORIGIN}/api/offline/snapshot`, { mode: "cors" });

    const route = swRouteOf(snapshot, STORAGE_ORIGIN);

    expect(route).toBe("network");
  });

  it("no toca el POST de una Server Action", () => {
    const action = request(`${APP_ORIGIN}/games/123`, { method: "POST", mode: "cors" });

    const route = swRouteOf(action, STORAGE_ORIGIN);

    expect(route).toBe("network");
  });

  it("no toca un pedido RSC", () => {
    const rsc = request(`${APP_ORIGIN}/library?_rsc=abc12`, { mode: "cors" });

    const route = swRouteOf(rsc, STORAGE_ORIGIN);

    expect(route).toBe("network");
  });

  it("no toca una imagen de la propia app", () => {
    const icon = request(`${APP_ORIGIN}/icon/192`, { destination: "image" });

    const route = swRouteOf(icon, STORAGE_ORIGIN);

    expect(route).toBe("network");
  });
});

describe("storageOriginOf", () => {
  it("devuelve el origen de la dirección de Supabase", () => {
    const supabaseUrl = "https://proyecto.supabase.co/";

    const origin = storageOriginOf(supabaseUrl);

    expect(origin).toBe(STORAGE_ORIGIN);
  });

  it.each([undefined, "", "no es una URL"])("devuelve null con %j", (supabaseUrl) => {
    const origin = storageOriginOf(supabaseUrl);

    expect(origin).toBeNull();
  });
});
