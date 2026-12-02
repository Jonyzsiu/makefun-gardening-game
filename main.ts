// Sunpatch Garden — hand-in program (Node 22, standard library only).
//
// The game is plain static files in game/ beside this file, and the 3 or 4
// screenshots in screenshots/. This program copies both into the output
// directory and writes output/dossier.json with the vendored make.fun
// library, which is the summary the judge reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for a game entry: the dossier text budget, at most four
// screenshots of at most 256 KiB, and game/ within 993 entries / 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry() {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

/** Walk a tree and count entries and bytes, so a refusal can say why. */
function treeSummary(root: string): { entries: number; bytes: number; missing: string[] } {
  const missing: string[] = [];
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      missing.push(rel === '' ? root : join(root, rel));
      continue;
    }
    for (const entry of listing) {
      entries += 1;
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const full = join(root, path);
      const st = lstatSync(full);
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else missing.push(`${path} (not a plain file)`);
    }
  }
  return { entries, bytes, missing };
}

copyEntry();

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  const game = treeSummary(join(outDir, 'game'));
  const shots = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'))
    : [];
  console.log(
    `Sunpatch Garden handed in: game/ ${game.entries} entries, ${game.bytes} bytes; ` +
      `${shots.length} screenshot(s); dossier.json written.`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const game = treeSummary(join(outDir, 'game'));
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(`  game/: ${game.entries} entries, ${game.bytes} bytes` + (game.missing.length > 0 ? `; problems: ${game.missing.join('; ')}` : ''));
  process.exitCode = 1;
}
