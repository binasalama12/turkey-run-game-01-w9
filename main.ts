// Gobble Break — entry program for make.fun's turkey-run-game-01 (Node 22,
// standard library only). The game itself is the game/ folder beside this file:
// plain static files a desktop browser loads offline (game/index.html plus its
// ES modules; no library, no network request). This program hands the entry in:
// it copies game/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library.
//
// Before copying, the program checks the entry is whole — an index page and at
// least three screenshots — because a missing screenshot would sink the entry
// at grading for a reason that has nothing to do with the game. After writing
// the dossier it prints one summary line, so a local run shows at a glance
// what was handed in.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireEntryFiles() {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) throw new Error('game/index.html is missing: the entry has no game to hand in');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
    : [];
  if (shots.length < 3) throw new Error(`only ${shots.length} screenshot(s) found: the entry needs 3 or 4`);
  return shots;
}

const shots = requireEntryFiles();

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));

console.log(`gobble-break: handed in game/ + ${shots.length} screenshots (${shots.join(', ')}) -> ${out}/dossier.json`);
