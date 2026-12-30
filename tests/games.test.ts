import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LABS } from '../src/engine/labs';

const SEA = 'algorithm-harbour', ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** The source of a game: the folder next door, or the copy that "npm run games" has downloaded. */
const source = (id: string, tag: string) => [resolve(ROOT, '..', id), join(ROOT, '.games', `${id}-${tag}`)].find((d) => existsSync(join(d, 'package.json')));

describe.each(LABS)('$id', ({ id, tag, tasks }) => {
  const dir = source(id, tag);
  it.skipIf(!dir)('has as many tasks as its card says', async () => {
    const from = (file: string) => import(/* @vite-ignore */ pathToFileURL(join(dir!, 'src/engine', file)).href) as Promise<Record<string, unknown[]>>;
    if (id === 'pc-building-simulator') { const [m, s] = [await from('modes.ts'), await from('steps.ts')]; expect(Number(s.LEVELS) + m.SCENARIOS.length + 2 * m.ORDERS.length).toBe(tasks); return; }
    if (id === SEA) { expect((await from('../levels/index.ts')).ENTRIES.length).toBe(tasks); return; }
    const c = await from('content.ts'); expect(c.MISSIONS.length + c.FAULTS.length + c.BRIEFS.length).toBe(tasks);
  });
  it.skipIf(!dir)('saves under the name this app looks for, and stops its clock while hidden', () => {
    const store = readFileSync(join(dir!, 'src/store/game.ts'), 'utf8'), game = readFileSync(join(dir!, 'src/ui/Game.tsx'), 'utf8');
    expect(store).toMatch(new RegExp(`(KEY = |name: )'${id}'`));
    if (id === SEA) { expect(game).toContain('return later('); expect(readFileSync(join(dir!, 'src/ui/later.ts'), 'utf8')).toContain('if (document.hidden)'); return; }
    expect(game).toContain('if (!document.hidden) tick()');
  });
  it('has its pictures', () => { for (const w of [800, 1600]) expect(existsSync(join(ROOT, `src/pictures/${id}-${w}.webp`))).toBe(true); });
  it.skipIf(!existsSync(join(ROOT, 'public/games')))('has been collected', () => { expect(readFileSync(join(ROOT, `public/games/${id}/index.html`), 'utf8')).toContain('id="root"'); });
});
