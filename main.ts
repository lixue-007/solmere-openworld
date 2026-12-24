// SOLMERE hand-in entry: ship the island, its four renders, and the dossier.
//
// The grader runs this file from the repository root with no network. It must
// therefore do exactly three things, deterministically, from files already in
// the repo: copy game/, copy screenshots/, and write dossier.json through the
// kit library in vendor/. Locally MAKEFUN_OUTPUT_DIR stands in for /output.

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));

// Caps for best-open-world-game-20261224-0000, as the competition states them:
// dossier text 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most
// 993 entries and 48 MiB with paths of at most 1,000 UTF-8 bytes.
const solmereCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

function outputDirectory(): string {
  const asked = process.env.MAKEFUN_OUTPUT_DIR;
  if (!asked) return '/output';
  return isAbsolute(asked) ? asked : resolve(process.cwd(), asked);
}

// Copy one repo subtree into the output, entries in name order so two runs
// over the same repo write the same tree. Returns how many files landed.
function shipTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let landed = 0;
  const names = readdirSync(from).sort();
  for (const name of names) {
    if (name.startsWith('.')) continue;
    const source = join(from, name);
    const target = join(to, name);
    if (statSync(source).isDirectory()) {
      landed += shipTree(source, target);
    } else {
      copyFileSync(source, target);
      landed += 1;
    }
  }
  return landed;
}

function main(): void {
  const out = outputDirectory();
  mkdirSync(out, { recursive: true });

  const gameFiles = shipTree(join(repoRoot, 'game'), join(out, 'game'));
  const shotFiles = shipTree(join(repoRoot, 'screenshots'), join(out, 'screenshots'));
  if (shotFiles < 3 || shotFiles > 4) {
    throw new Error(`SOLMERE hands in 3 or 4 screenshots, found ${shotFiles}`);
  }

  const dossier = buildDossier(repoRoot, solmereCaps);
  writeFileSync(join(out, 'dossier.json'), dossier);

  console.log(
    `SOLMERE handed in: ${gameFiles} game file(s), ${shotFiles} screenshot(s), ` +
      `dossier.json ${dossier.length} bytes -> ${out}`,
  );
}

main();
