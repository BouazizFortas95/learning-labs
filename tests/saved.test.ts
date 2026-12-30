import { beforeEach, describe, expect, it } from 'vitest';
import { doneIn, langIn, loadOwn, saveOwn, tellLang } from '../src/engine/saved';

const PC = 'pc-building-simulator', IDS = [PC, 'logic-lab', 'solar-power-lab'];
let data: Record<string, string>; const store = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
const put = (id: string, x: unknown) => { data[id] = JSON.stringify(x); };
beforeEach(() => { data = {}; });

describe('progress', () => {
  it('counts missions and repairs, and exams that were passed', () => {
    put('logic-lab', { lang: 'en', best: { 'mission:and': 3, 'mission:half': 1, 'fault:gate': 2, 'exam:a': 60, 'exam:b': 59 }, lab: {} }); expect(doneIn(store, 'logic-lab')).toBe(4);
  });
  it('counts a lesson of the PC game once, whichever parts were used', () => {
    put(PC, { state: { levels: { 'atx-intel:1': 0, 'matx-amd:1': 2, 'atx-intel:2': 1 }, best: { 'trouble:silent': 1, 'exam:office': 91, 'challenge:office': 30 } }, version: 1 }); expect(doneIn(store, PC)).toBe(4);
  });
  it('counts an algorithm once it has all three stars', () => { put('algorithm-harbour', { lang: 'ar', stars: { deliver: 7, swap: 3, heap: 7, sat: 4 } }); expect(doneIn(store, 'algorithm-harbour')).toBe(2); expect(langIn(store, 'algorithm-harbour')).toBe('ar'); });
  it.each(['', 'null', '[]', '7', '{', '{"best":[1,2]}', '{"best":{"mission:a":"x"}}', '{"state":null}'])('takes damaged data %j for no progress', (text) => { for (const id of IDS) { data[id] = text; expect(doneIn(store, id)).toBe(0); expect(langIn(store, id)).toBeNull(); } });
});

describe('language', () => {
  it('changes only the language of a game', () => {
    const best = { 'mission:and': 3 }, lab = { parts: [1, 2] };
    put('logic-lab', { lang: 'en', sound: false, best, lab }); tellLang(store, 'logic-lab', 'ar'); expect(JSON.parse(data['logic-lab'])).toEqual({ lang: 'ar', sound: false, best, lab });
    put(PC, { state: { lang: 'en', music: false, levels: { 'atx-intel:1': 0 } }, version: 1 }); tellLang(store, PC, 'ar'); expect(JSON.parse(data[PC])).toEqual({ state: { lang: 'ar', music: false, levels: { 'atx-intel:1': 0 } }, version: 1 });
  });
  it('reaches games that were never played', () => { for (const id of IDS) { tellLang(store, id, 'ar'); expect(langIn(store, id)).toBe('ar'); } expect(JSON.parse(data[PC])).toEqual({ state: { lang: 'ar' }, version: 1 }); });
  it('comes from the app, then from a game, then from the browser', () => {
    expect(loadOwn(store, IDS, 'fr-FR').lang).toBe('en'); expect(loadOwn(store, IDS, 'ar-DZ').lang).toBe('ar');
    put('solar-power-lab', { lang: 'ar' }); expect(loadOwn(store, IDS, 'en').lang).toBe('ar');
    saveOwn(store, { lang: 'en', last: 'logic-lab' }); expect(loadOwn(store, IDS, 'ar')).toEqual({ lang: 'en', last: 'logic-lab' });
  });
  it('forgets a last game that does not exist', () => { put('learning-labs', { lang: 'xx', last: 'chess' }); expect(loadOwn(store, IDS)).toEqual({ lang: 'en', last: null }); });
  it('works without storage', () => { const none = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } }; tellLang(none, 'logic-lab', 'ar'); saveOwn(none, { lang: 'en', last: null }); expect(doneIn(none, 'logic-lab')).toBe(0); expect(loadOwn(none, IDS).lang).toBe('en'); });
});
