import { describe, expect, it, vi } from 'vitest';
import { keepOpen, pick, type Standing } from '../src/engine/feature';
import { fromHash, LABS } from '../src/engine/labs';
import { hold, setAsleep } from '../src/engine/pause';
import { moveOf, placeOf, SPRING, spring } from '../src/engine/stack';
import { dicts } from '../src/i18n';

const IDS = LABS.map((l) => l.id);
describe('top card', () => {
  // These hold for any rule in pick(): whatever it prefers, it has to name one of the games.
  const cases: Standing[][] = [0, 1].flatMap((all) => [null, ...IDS].flatMap((last) => [null, ...IDS].map((paused) => LABS.map((l, i) => ({ id: l.id, tasks: 20, done: all ? 20 : (i * 7) % 21, paused: paused === l.id, last: last === l.id })))));
  it('is always one of the games', () => { for (const c of cases) expect(IDS).toContain(pick(c)); });
});
describe('stack', () => {
  const n = IDS.length, all = IDS.map((_, i) => i);
  it('gives every card its own place, with the front card at 0', () => { for (const f of all) { expect(placeOf(f, f, n)).toBe(0); expect(all.map((i) => placeOf(i, f, n)).sort()).toEqual(all); } });
  it('drops the cards that lay in front of the chosen one, and moves the others up', () => { for (const from of all) for (const to of all) for (const i of all) { const [was, is] = [placeOf(i, from, n), placeOf(i, to, n)], move = moveOf(i, from, to, n); expect(move === 'fall').toBe(is > was); expect(move).not.toBe('rise'); } });
  it('brings the last card up when it turns back, and moves the others down', () => { for (const from of all) { const to = (from + n - 1) % n; expect(all.filter((i) => moveOf(i, from, to, n, true) === 'rise')).toEqual([to]); expect(all.filter((i) => moveOf(i, from, to, n, true) === 'shift')).toHaveLength(n - 1); } });
  it('springs past its goal once and ends exactly on it', () => { const v = Array.from({ length: 101 }, (_, i) => spring(i / 100)); expect([v[0], v[100]]).toEqual([0, 1]); expect(Math.max(...v)).toBeGreaterThan(1.02); expect(Math.max(...v)).toBeLessThan(1.2); expect(SPRING).toMatch(/^linear\(0, .*, 1\)$/); });
});
describe('addresses and open games', () => {
  it('knows its games and nothing else', () => { expect(fromHash('#/logic-lab')).toBe('logic-lab'); for (const h of ['', '#', '#/', '#/chess', '#/logic-lab/x']) expect(fromHash(h)).toBeNull(); });
  it('keeps the last two games', () => { expect(keepOpen([], 'a')).toEqual(['a']); expect(keepOpen(['a'], 'b')).toEqual(['b', 'a']); expect(keepOpen(['b', 'a'], 'a')).toEqual(['a', 'b']); expect(keepOpen(['b', 'a'], 'c')).toEqual(['c', 'b']); });
});
describe('pausing', () => {
  it('hides the game from itself, holds its pictures and its sound, then lets it go on', () => {
    vi.stubGlobal('document', { hidden: false });
    const log: string[] = [], doc = Object.assign(new EventTarget(), {}) as unknown as Document; doc.addEventListener('visibilitychange', () => log.push(String(doc.hidden)));
    class Ctx { suspend = async () => void log.push('suspend'); resume = async () => void log.push('resume'); }
    const drawn: string[] = [], stopped: number[] = [], win = { document: doc, AudioContext: Ctx, requestAnimationFrame: (f: () => void) => { f(); return 7; }, cancelAnimationFrame: (id: number) => stopped.push(id) } as unknown as Window & { AudioContext: typeof Ctx };
    hold(win); hold(win); const made = new win.AudioContext(); expect(made).toBeInstanceOf(Ctx); expect(doc.hidden).toBe(false);
    setAsleep(win, true); setAsleep(win, true); expect(doc.hidden).toBe(true); expect(doc.visibilityState).toBe('hidden');
    win.requestAnimationFrame(() => drawn.push('kept')); win.cancelAnimationFrame(win.requestAnimationFrame(() => drawn.push('cancelled'))); win.cancelAnimationFrame(7); expect(drawn).toEqual([]); expect(stopped).toEqual([7]);
    setAsleep(win, false); expect(doc.hidden).toBe(false); expect(log).toEqual(['suspend', 'true', 'resume', 'false']); expect(drawn).toEqual(['kept']); expect(win.requestAnimationFrame(() => drawn.push('new'))).toBe(7); expect(drawn).toEqual(['kept', 'new']); vi.unstubAllGlobals();
  });
});
describe('texts and colours', () => {
  it('has the same texts in both languages, with the same blanks', () => {
    const flat = (x: unknown, at = ''): [string, string][] => (typeof x === 'string' ? [[at, x]] : Object.entries(x as object).flatMap(([k, v]) => flat(v, `${at}.${k}`)));
    const en = flat(dicts.en), ar = new Map(flat(dicts.ar)); expect(ar.size).toBe(en.length); const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, v] of en) { expect(ar.get(k)?.trim(), k).toBeTruthy(); expect(blanks(ar.get(k)!), k).toBe(blanks(v)); if (!/other/.test(k)) expect(ar.get(k), k).toMatch(/[\u0600-\u06ff]/); }
  });
  it('describes every game in a sentence or two', () => { for (const T of Object.values(dicts)) { expect(Object.keys(T.labs)).toEqual(IDS); for (const [, text] of Object.values(T.labs)) expect(text.length).toBeLessThan(90); } });
  it('has a colour for every game that can be read on a dark card', () => {
    const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    for (const l of LABS) expect((light(l.accent) + 0.05) / (light('#18181b') + 0.05), l.id).toBeGreaterThan(4.5); expect(new Set(LABS.map((l) => l.accent)).size).toBe(LABS.length);
  });
});
