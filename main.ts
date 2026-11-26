// DompetKeluarga — entrypoint (Node 22, standard library only).
// Hands the site in: copies app/ and screenshots/ from beside this file
// into the output directory and writes dossier.json there with buildDossier
// from ./vendor/makefun-frontend.ts.
// The output directory itself is never removed: the grader runs this with a
// read-only filesystem root, so deleting /output would fail. Only the
// directory's CONTENTS are cleared, then the fresh files are copied in.
// Paths resolve from this file's location, never from the working directory.
import { buildDossier } from "./vendor/makefun-frontend.ts";
import {
  cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync,
  statSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) cpSync(from, to);
  }
}

function main(): void {
  const appSrc = join(HERE, "app");
  const shotsSrc = join(HERE, "screenshots");
  if (!existsSync(appSrc) || !statSync(appSrc).isDirectory()) {
    throw new Error("main.ts: app/ is missing beside main.ts");
  }
  clearContents(OUT);
  copyTree(appSrc, join(OUT, "app"));
  if (existsSync(shotsSrc) && statSync(shotsSrc).isDirectory()) {
    copyTree(shotsSrc, join(OUT, "screenshots"));
  }
  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
    app_path_max_bytes: 1000,
  });
  writeFileSync(join(OUT, "dossier.json"), dossier);
  const indexBytes = readFileSync(join(OUT, "app", "index.html")).length;
  console.log(`handed in: app/index.html ${indexBytes} bytes, dossier.json ${dossier.length} bytes -> ${OUT}`);
}

main();
