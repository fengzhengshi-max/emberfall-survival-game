// Emberfall — make.fun entry program.
// Copies game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR, or ./out) and writes dossier.json there with the
// kit's vendored builder. Standard library only; two runs produce
// byte-identical output: files are copied in sorted path order and the
// dossier is canonical JSON.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || join(here, 'out'));

// Fail loudly (instead of shipping a half-empty entry) when a part is missing.
if (!existsSync(join(here, 'game', 'index.html'))) throw new Error('game/index.html is missing');
if (!existsSync(join(here, 'screenshots'))) throw new Error('screenshots/ is missing — take the four shots first');

mkdirSync(outDir, { recursive: true });
// The grader mounts the output directory itself (mode 0777, owned by
// root): the program runs as an unprivileged user and must never remove,
// rename or chmod that directory — only clear the entries inside it.
// (rmSync(outDir, { recursive: true }) fails with EACCES there and the
// graded run exits 1; locally ./out is an ordinary directory, which is
// why the failure only showed up on the server.)
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Emberfall entry written to ${outDir} (dossier.json ${dossier.length} bytes)`);
