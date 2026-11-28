// main.ts — the entrypoint make.fun runs (Node 22+, standard library only).
//
// What it does, in plain terms: take the site in app/ and the screenshots in
// screenshots/ that sit next to this file, copy them into the output folder
// the grader hands us, and write dossier.json there with the kit's vendored
// library. The dossier is the summary the judge reads: which files the first
// load fetches, the site's source, and the screenshots in order.
//
// Run it locally like this (out/ stands in for the grader's /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The library in vendor/makefun-frontend.ts is the kit's copy, unchanged:
// the gate rebuilds the dossier with its own copy and compares the two
// byte for byte, so this file must not edit the library or its options.

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output folder, then the site and its screenshots, as they are.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });

const shotsDir = join(here, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: at most 4 screenshots, each at most 256 KiB;
// the site itself at most 993 files and 16 MiB; the dossier text capped at
// 160 KiB so the judge's outline stays readable.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, 'dossier.json'), dossier);

const shotNames = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')).sort() : [];
console.log(`Hearth & Ledger: copied app/ and ${shotNames.length} screenshot(s) to ${out}, wrote dossier.json.`);
