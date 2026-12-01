// Core Rush — submission program (main.ts, Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR when set, else /output) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function fail(message: string, error?: unknown): never {
  const detail = error instanceof Error ? `: ${error.message}` : '';
  console.error(`main.ts: ${message}${detail}`);
  process.exit(1);
}

try {
  mkdirSync(outDir, { recursive: true });

  // Start clean so a stale file from an earlier run can never leak in.
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }

  const gameDir = join(repoDir, 'game');
  const shotsDir = join(repoDir, 'screenshots');
  if (!existsSync(gameDir)) fail('game/ is missing from the repository');
  if (!existsSync(shotsDir)) fail('screenshots/ is missing from the repository');

  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 4 * 1024 * 1024,
    screenshots: { max: 8, max_bytes: 4 * 1024 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${outDir} (dossier.json ${dossier.length} bytes)`);
} catch (error) {
  fail('failed to build the output', error);
}
