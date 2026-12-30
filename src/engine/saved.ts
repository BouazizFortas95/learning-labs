/**
 * Every game keeps its progress in the browser's storage, under its own name. Games on the same address share that
 * storage, so this app can read what has been done and tell a game which language to start in.
 */
export type Lang = 'en' | 'ar';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
type Bag = Record<string, unknown>;
const PC = 'pc-building-simulator', SEA = 'algorithm-harbour', OWN = 'learning-labs', PASS = 60;

const bag = (x: unknown): Bag => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Bag) : {});
const read = (store: Store, key: string): Bag => { try { return bag(JSON.parse(store.getItem(key) ?? '{}')); } catch { return {}; } };
const write = (store: Store, key: string, x: Bag) => { try { store.setItem(key, JSON.stringify(x)); } catch { /* storage is full or blocked: the app works without it */ } };
const isLang = (x: unknown): x is Lang => x === 'en' || x === 'ar';
/** The PC game wraps its data as { state, version }. */
const inner = (id: string, saved: Bag) => (id === PC ? bag(saved.state) : saved);

/** Number of finished tasks. An exam counts once it is passed, and an algorithm once it has all three stars (1 + 2 + 4). */
export function doneIn(store: Store, id: string): number {
  const s = inner(id, read(store, id)); if (id === SEA) return Object.values(bag(s.stars)).filter((n) => n === 7).length;
  const best = Object.entries(bag(s.best)).filter(([k, n]) => typeof n === 'number' && (/^(exam|challenge):/.test(k) ? n >= PASS : /^(mission|fault|trouble):/.test(k) && n > 0)).length;
  // The PC game's ten lessons can be done with several sets of parts: "atx-intel:3". Each lesson counts once.
  return best + (id === PC ? new Set(Object.keys(bag(s.levels)).map((k) => k.split(':')[1])).size : 0);
}
export const langIn = (store: Store, id: string): Lang | null => { const l = inner(id, read(store, id)).lang; return isLang(l) ? l : null; };
/** Sets the language a game starts in and leaves everything else as it is. */
export function tellLang(store: Store, id: string, lang: Lang) {
  const saved = read(store, id); if (langIn(store, id) === lang) return;
  write(store, id, id === PC ? { version: 1, ...saved, state: { ...bag(saved.state), lang } } : { ...saved, lang });
}

export interface Own { lang: Lang; last: string | null }
/** On the first visit the app speaks the language of a game that has been played before, or else that of the browser. */
export function loadOwn(store: Store, ids: string[], browser = 'en'): Own {
  const o = read(store, OWN), known = ids.map((id) => langIn(store, id)).find(Boolean);
  return { lang: isLang(o.lang) ? o.lang : (known ?? (browser.startsWith('ar') ? 'ar' : 'en')), last: typeof o.last === 'string' && ids.includes(o.last) ? o.last : null };
}
export const saveOwn = (store: Store, o: Own) => write(store, OWN, { ...o });
