// Emberfall Duels — hand-in program (Node 22, standard library only).
//
// Round 3 build: the climb grew from three stages to five (an ash wraith
// and a thorned elite golem now stand before the dragon), the deck grew
// from 18 to 21 cards (Thornmail's reflect, Overload's recoil, the
// Banner's lasting Strength), the title became a poster with the route
// of the climb drawn on it, and the victory screen pays out spoils and
// a duel rank. The game itself is the plain static site in game/ (open
// game/index.html in a desktop browser, no build step, no network).
// This program hands it in:
// it copies game/ and screenshots/ into the output directory and writes
// dossier.json there with buildDossier from the vendored make.fun library,
// byte for byte the summary the grader rebuilds and compares.
//
// Run it the way the grader does, with MAKEFUN_OUTPUT_DIR standing in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: at most 4 screenshots of 256 KiB each,
// at most 993 entries and 48 MiB under game/, paths at most 1,000 bytes,
// and the dossier's source text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(outDir, 'screenshots')).length;
  const srcCount = readdirSync(join(outDir, 'game', 'src')).length;
  console.log(`main.ts: handed in Emberfall Duels (21 cards, 5 foes, thorns and overload) — dossier ${dossier.length} bytes, ${shotCount} screenshots, ${srcCount} game source files, game copied to ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: entry refused — ${err.message}`);
  process.exitCode = 1;
}
