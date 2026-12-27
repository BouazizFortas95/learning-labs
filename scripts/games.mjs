/**
 * Builds every game and puts it into public/games/<id>, from where the app opens it.
 *
 *   npm run games                  takes the game folders next to this one, and downloads those that are missing
 *   npm run games -- --published   takes the published versions named in src/labs.json, whatever lies next door
 *   npm run games -- logic-lab     only the games named
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OWNER = 'https://github.com/BouazizFortas95';
const args = process.argv.slice(2), published = args.includes('--published'), only = args.filter((a) => !a.startsWith('--'));
const all = JSON.parse(readFileSync(join(ROOT, 'src/labs.json'), 'utf8')), labs = all.filter((l) => !only.length || only.includes(l.id));
const unknown = only.filter((id) => !all.some((l) => l.id === id)); if (unknown.length) { console.error(`No such game: ${unknown.join(', ')}`); process.exit(1); }

/** Runs a command and keeps its output for the case that it fails. */
const run = (cmd, cwd) => new Promise((ok, no) => {
  const p = spawn(cmd, { cwd, shell: true }); let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => (code ? no(new Error(`${cmd}\n${out.slice(-2000)}`)) : ok())); p.on('error', no);
});

async function collect({ id, tag }) {
  const near = resolve(ROOT, '..', id), local = !published && existsSync(join(near, 'package.json')), dir = local ? near : join(ROOT, '.games', `${id}-${tag}`);
  if (!existsSync(dir)) await run(`git clone --quiet --depth 1 --branch ${tag} ${OWNER}/${id}.git "${dir}"`, ROOT);
  if (!existsSync(join(dir, 'node_modules'))) await run('npm ci --no-audit --no-fund', dir);
  await run(`npx vite build --outDir "${join(ROOT, 'public/games', id)}" --emptyOutDir`, dir);
  console.log(`${id}: ${local ? 'from the folder next door' : tag}`);
}

// Two at a time: a build uses several cores by itself.
const queue = [...labs]; let failed = false;
await Promise.all([0, 1].map(async () => { for (let l; (l = queue.shift()); ) try { await collect(l); } catch (e) { failed = true; console.error(`${l.id} failed: ${e.message}`); } }));
process.exit(failed ? 1 : 0);
