import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { keepOpen, pick, type Standing } from '../engine/feature';
import { fromHash, LABS, labOf } from '../engine/labs';
import { doneIn, langIn, loadOwn, saveOwn, tellLang, type Lang } from '../engine/saved';
import { dicts } from '../i18n';
import Home, { type Part } from './Home';
import { calm } from './look';
import Player from './Player';

const IDS = LABS.map((l) => l.id), counts = () => Object.fromEntries(IDS.map((id) => [id, doneIn(localStorage, id)]));
const standing = (done: Record<string, number>, open: string[], last: string | null): Standing[] => LABS.map((l) => ({ id: l.id, tasks: l.tasks, done: Math.min(done[l.id], l.tasks), paused: open.includes(l.id), last: last === l.id }));

export default function App() {
  const [own, setOwn] = useState(() => loadOwn(localStorage, IDS, navigator.language)), [done, setDone] = useState(counts);
  const [now, setNow] = useState(() => fromHash(location.hash)), [open, setOpen] = useState<string[]>([]), [moving, setMoving] = useState<{ id: string; part: Part } | null>(null);
  const [front, setFront] = useState(() => IDS.indexOf(pick(standing(done, [], own.last)))), part = useRef<Part>('stack');
  const at = useRef(now), lang = useRef(own.lang), T = dicts[own.lang]; lang.current = own.lang;

  /** Before a game loads, it is told the language of the app. */
  const enter = useCallback((id: string) => { tellLang(localStorage, id, lang.current); setNow(id); setOpen((o) => keepOpen(o, id)); setOwn((o) => ({ ...o, last: id })); }, []);
  useEffect(() => { if (at.current) enter(at.current); }, [enter]);

  // Cards are links. Clicks, the back button and links from elsewhere all arrive here.
  useEffect(() => {
    const go = () => {
      const from = at.current, to = fromHash(location.hash); if (from === to) return; at.current = to;
      const change = () => flushSync(() => { if (to) enter(to); else { setNow(null); setDone(counts()); } if (part.current === 'stack') setFront(IDS.indexOf((to ?? from)!)); });
      // The picture on the card grows into the game, and the game shrinks back into the card it was opened from.
      const land = () => { if (!to && from) { const card = document.querySelector<HTMLElement>(`${part.current === 'stack' ? '.stack' : '.all'} [data-lab="${from}"]`); card?.scrollIntoView({ block: 'nearest' }); card?.focus({ preventScroll: true }); } };
      if (!document.startViewTransition || calm() || document.hidden) { change(); land(); return; }
      flushSync(() => setMoving({ id: (to ?? from)!, part: part.current }));
      const move = document.startViewTransition(() => { change(); land(); });
      move.finished.catch(() => undefined).finally(() => setMoving(null));
    };
    addEventListener('hashchange', go); return () => removeEventListener('hashchange', go);
  }, [enter]);

  // A game writes its progress and its language into the shared storage, also when it runs in another tab.
  useEffect(() => {
    const heard = (e: StorageEvent) => { if (e.key && !IDS.includes(e.key)) return; setDone(counts()); const l = e.key && e.key === at.current && langIn(localStorage, e.key); if (l) setOwn((o) => (o.lang === l ? o : { ...o, lang: l })); };
    addEventListener('storage', heard); return () => removeEventListener('storage', heard);
  }, []);

  useEffect(() => saveOwn(localStorage, own), [own]);
  useLayoutEffect(() => {
    const root = document.documentElement; root.lang = own.lang; root.dir = own.lang === 'ar' ? 'rtl' : 'ltr'; root.classList.toggle('playing', !!now);
    document.title = now ? `${T.labs[now][0]} | ${T.title}` : T.title;
  }, [own.lang, now, T]);

  const cards = useMemo(() => standing(done, open, own.last), [done, open, own.last]);
  const setLang = (l: Lang) => setOwn((o) => ({ ...o, lang: l }));
  return <>
    <Home T={T} cards={cards} last={own.last} front={front} setFront={setFront} away={!!now} moving={now ? null : moving} chosen={(p) => { part.current = p; }} setLang={setLang} />
    {/* Sorted by name, because a frame that changes its place in the page would load again. */}
    {[...open].sort().map((id) => <Player key={id} lab={labOf(id)!} T={T} front={now === id} />)}
  </>;
}
