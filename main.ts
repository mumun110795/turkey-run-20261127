// Hand-in program for The Great Gobble Getaway (turkey-run-game-01), Node 22 standard
// library only. The game itself is the static site under game/ — index.html and its ES
// modules, no library, no network — and this program delivers it: it copies game/ and
// screenshots/ into the output directory and writes dossier.json there with the
// vendored make.fun library, so the dossier describes exactly what was handed in.
// Run it twice and the output is byte-identical: the copies are plain file copies and
// buildDossier is deterministic.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory itself is never removed (it may be a mounted volume); only
// what a previous run left inside it is cleared, so a re-run cannot leak stale files
// into the dossier.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The gate's own caps, passed through so this program refuses exactly what the
// scorer would refuse: at most 4 screenshots of 256 KiB each, at most 993 game
// entries and 48 MiB of game files, no game path over 1000 bytes.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
