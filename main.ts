// main.ts — Kopi Terakhir FC, entri best-soccer-game-20261207-1600.
// Node 22, standard library only. The grader runs this in a fresh container
// with no network, /bot read-only (this repository) and /output writable, so
// the program does exactly three things: copy game/, copy screenshots/, and
// write /output/dossier.json with the vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally first with `node serve.ts`, then open
// http://localhost:8080 and play it in a desktop browser.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildDossier, DOSSIER_MAX_BYTES, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = new URL('.', import.meta.url).pathname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the sealed scorer enforces (see competition.yaml, "Gate"): the dossier
// text cap is the only one that shapes bytes; the rest refuse an entry the
// scorer would refuse anyway, so a local run fails loudly instead of
// submitting something invalid.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Pre-flight: fail fast with a plain sentence when a hand-in folder is
  // missing, instead of letting buildDossier report it later.
  for (const dir of ['game', 'screenshots']) {
    if (!existsSync(`${repoRoot}${dir}`)) {
      console.error(`main.ts: ${dir}/ is missing from the repository`);
      process.exitCode = 1;
      return;
    }
  }
  mkdirSync(outDir, { recursive: true });
  cpSync(`${repoRoot}game`, `${outDir}/game`, { recursive: true });
  mkdirSync(`${outDir}/screenshots`, { recursive: true });
  cpSync(`${repoRoot}screenshots`, `${outDir}/screenshots`, { recursive: true });
  try {
    writeFileSync(`${outDir}/dossier.json`, buildDossier(outDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(refusalReport(outDir, err));
    process.exitCode = 1;
  }
}

// When buildDossier refuses, say why in plain words: which files are over
// which cap, and whether a screenshot is not a PNG or JPEG at all. This
// reads only directory listings and each screenshot's first bytes, the same
// way the scorer's own caps describe the entry.
function refusalReport(out: string, err: Error): string {
  const lines: string[] = [`main.ts: no dossier.json written: ${err.message}`];
  const shots = `${out}/screenshots`;
  try {
    for (const name of readdirSync(shots).sort()) {
      const path = `${shots}/${name}`;
      if (!lstatSync(path).isFile()) continue;
      const size = lstatSync(path).size;
      if (size > DOSSIER_MAX_BYTES) lines.push(`  screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
      const head = readFileSync(path).subarray(0, 8);
      const png = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!png && !jpeg) lines.push(`  screenshots/${name} is neither a PNG nor a JPEG`);
    }
  } catch {
    lines.push('  screenshots/ could not be read');
  }
  try {
    const count = readdirSync(`${out}/game`).length;
    if (count === 0) lines.push('  game/ is empty');
  } catch {
    lines.push('  game/ could not be read');
  }
  return lines.join('\n');
}

handIn();
