// Gobble Dash — the entrypoint: hands the game in.
// Copies game/ and screenshots/ from this repository into the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Standard library only; runs twice and writes the same bytes both times.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty: text 160 KiB, 4 screenshots at 256 KiB,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyDir(name) {
  const src = join(repoRoot, name);
  if (!existsSync(src)) throw new Error(`main.ts: no ${name}/ directory in the repository`);
  cpSync(src, join(outDir, name), { recursive: true });
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
copyDir('game');
copyDir('screenshots');
writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
