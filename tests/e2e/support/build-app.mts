// Compila la app para los e2e. Fuera del CI, si el código no cambió desde el último build de e2e, reusa ese.
// Un build común no sirve: las variables públicas de los servidores falsos (APP_ENV) quedan fijas al compilar.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { APP_ENV } from "./constants.ts";

const DIST_DIR = ".next";
const BUILD_ID_FILE = path.join(DIST_DIR, "BUILD_ID");
// Dentro de .next porque `next build` lo vacía: un build común se lleva la marca.
const STAMP_FILE = path.join(DIST_DIR, "e2e-build.json");
const NEXT_BIN = path.join("node_modules", "next", "dist", "bin", "next");

// Carpetas de la raíz que no entran en el build: tests, docs, migraciones y lo que generan las herramientas.
const IGNORED_ROOT_DIRS = new Set([
  ".claude",
  ".git",
  ".github",
  ".idea",
  ".next",
  "coverage",
  "design",
  "docs",
  "drizzle",
  "node_modules",
  "openspec",
  "playwright-report",
  "test-results",
  "tests",
]);
const IGNORED_FILE = /(\.md|\.tsbuildinfo|^next-env\.d\.ts)$/;

type Stamp = { fingerprint: string; buildId: string };

/** Los archivos que pueden cambiar el build: los de la raíz (configuración, dependencias, .env) y sus carpetas. */
function buildInputs(): string[] {
  return readdirSync(".", { withFileTypes: true })
    .flatMap((entry) => {
      if (!entry.isDirectory()) return [entry.name];
      if (IGNORED_ROOT_DIRS.has(entry.name)) return [];
      return readdirSync(entry.name, { withFileTypes: true, recursive: true })
        .filter((child) => child.isFile())
        .map((child) => path.join(child.parentPath, child.name));
    })
    .filter((file) => !IGNORED_FILE.test(path.basename(file)))
    .map((file) => file.split(path.sep).join("/"))
    .sort((a, b) => a.localeCompare(b));
}

function fingerprint(): string {
  const hash = createHash("sha256");
  hash.update(`${process.version}\0${JSON.stringify(APP_ENV)}\0`);
  for (const file of buildInputs()) {
    hash.update(`${file}\0`);
    hash.update(readFileSync(file));
    hash.update("\0");
  }
  return hash.digest("hex");
}

function readStamp(): Stamp | undefined {
  if (!existsSync(STAMP_FILE) || !existsSync(BUILD_ID_FILE)) return undefined;
  return JSON.parse(readFileSync(STAMP_FILE, "utf8")) as Stamp;
}

/** Sirve solo el build que dejó este script, para este código: si otro build pisó .next, su BUILD_ID es otro. */
function canReuse(current: string): boolean {
  const stamp = readStamp();
  return stamp?.fingerprint === current && stamp.buildId === readFileSync(BUILD_ID_FILE, "utf8");
}

function build(current: string): void {
  const result = spawnSync(process.execPath, [NEXT_BIN, "build"], {
    stdio: "inherit",
    env: { ...process.env, ...APP_ENV },
  });
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    return;
  }
  const stamp: Stamp = { fingerprint: current, buildId: readFileSync(BUILD_ID_FILE, "utf8") };
  writeFileSync(STAMP_FILE, JSON.stringify(stamp));
}

const current = fingerprint();
if (!process.env.CI && canReuse(current)) {
  // Por stderr: Playwright no muestra la salida estándar de los servidores.
  process.stderr.write("Reusa el último build de e2e: el código no cambió.\n");
} else {
  build(current);
}
