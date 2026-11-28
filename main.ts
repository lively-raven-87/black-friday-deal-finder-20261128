// PriceWatch hand-in (Node 22, standard library only).
//
// Copies app/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, whose bytes the scorer compares with its own copy.
//
// The output directory itself is never removed: only the entries inside
// it are cleared, so a grader-owned /output mount stays in place.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-frontend.ts";
import type { DossierCaps } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function clearContents(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const appDir = join(dir, "app");
  if (!existsSync(appDir)) {
    found.push("dossier: app/ is missing");
    return found;
  }
  const shotsDir = join(dir, "screenshots");
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => !n.startsWith("."))
    : [];
  if (shots.length > CAPS.screenshots.max) {
    found.push(`dossier cap: ${shots.length} screenshots, max ${CAPS.screenshots.max}`);
  }
  for (const name of shots) {
    const bytes = readFileSync(join(shotsDir, name)).length;
    if (bytes > CAPS.screenshots.max_bytes) {
      found.push(`dossier cap: screenshots/${name} is ${bytes} bytes, max ${CAPS.screenshots.max_bytes}`);
    }
  }
  return found;
}

mkdirSync(outDir, { recursive: true });
clearContents(outDir);
cpSync(join(here, "app"), join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, CAPS));
  console.log("wrote", join(outDir, "dossier.json"));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  for (const line of listRefusals(outDir)) console.error(line);
  console.error("dossier:", err.message);
  process.exitCode = 1;
}
