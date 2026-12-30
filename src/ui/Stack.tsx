import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Standing } from '../engine/feature';
import { labOf } from '../engine/labs';
import { moveOf, placeOf, SPRING, TIME } from '../engine/stack';
import type { Dict } from '../i18n';
import Card from './Card';
import { calm, look } from './look';

interface Props { T: Dict; cards: Standing[]; front: number; setFront: (n: number) => void; away: boolean; moving: string | null; chosen: () => void }

/** The games as cards behind each other. The front one falls, slips behind the others, and the next one comes forward. */
export default function Stack({ T, cards, front, setFront, away, moving, chosen }: Props) {
  const n = cards.length, box = useRef<HTMLDivElement>(null), turned = useRef<{ from: number; back: boolean; was: { transform: string; opacity: string }[] } | null>(null);
  const [auto, setAuto] = useState(() => !calm()), [busy, setBusy] = useState(false), [seen, setSeen] = useState(true);
  const items = () => [...box.current!.children] as HTMLElement[];

  /** Notes where every card is at this moment, also in the middle of a movement, and changes the order. */
  const turn = useCallback((to: number, back = false) => {
    if (to === front) return;
    turned.current = { from: front, back, was: items().map((el) => { const s = getComputedStyle(el); return { transform: s.transform, opacity: s.opacity }; }) };
    setFront(to);
  }, [front, setFront]);
  const next = useCallback(() => turn((front + 1) % n), [turn, front, n]);
  const choose = (to: number, back = false) => { setAuto(false); turn(to, back); }, forth = () => choose((front + 1) % n), before = () => choose((front + n - 1) % n, true);
  /** A finger that moves sideways turns the stack: forward when it follows the reading direction backwards, as with pages. */
  const finger = useRef<{ x: number; y: number } | null>(null);
  const lift = (x: number, y: number) => { const f = finger.current; finger.current = null; if (!f || Math.abs(x - f.x) < 40 || Math.abs(x - f.x) < Math.abs(y - f.y)) return; ((x < f.x) === (document.documentElement.dir !== 'rtl') ? forth : before)(); };

  // The cards already have their new places here. They are moved there from where they were.
  useLayoutEffect(() => {
    const t = turned.current; turned.current = null; const els = items(); els.forEach((el) => el.getAnimations().forEach((a) => a.cancel())); if (!t || calm()) return;
    els.forEach((el, i) => {
      const s = getComputedStyle(el), goal = { transform: s.transform, opacity: s.opacity }, was = t.was[i], move = moveOf(i, t.from, front, n, t.back), place = placeOf(i, front, n);
      if (move === 'shift') { el.animate([was, goal], { duration: TIME.move, delay: t.back ? 0 : TIME.follow + place * TIME.apart, easing: SPRING, fill: 'backwards' }); return; }
      // Down, and at the lowest point behind the others or in front of them.
      const fall = move === 'fall', down = new DOMMatrix(fall ? was.transform : goal.transform); down.f += el.offsetHeight * 0.68;
      const half = fall ? TIME.behind : TIME.follow, all = half + TIME.move, delay = fall ? placeOf(i, t.from, n) * TIME.apart : 0, zIndex = fall ? 2 * n - placeOf(i, t.from, n) : 0;
      el.animate([{ ...was, easing: 'cubic-bezier(0.6, 0, 0.7, 0.6)' }, { transform: down.toString(), opacity: fall ? 0.3 : 0, offset: half / all, easing: SPRING }, goal], { duration: all, delay, fill: 'backwards' });
      el.animate([{ zIndex }, { zIndex }], { duration: half, delay, fill: 'backwards' });
    });
  }, [front, n]);

  // Not while somebody points at the stack, not behind a game, not outside the window.
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!auto || busy || away || !seen) return; const t = setInterval(() => { if (!document.hidden) next(); }, TIME.rest); return () => clearInterval(t); }, [auto, busy, away, seen, next]);

  return <>
    <section className="stack" style={{ '--deep': n - 1 } as CSSProperties} aria-label={T.stack} onPointerEnter={(e) => e.pointerType === 'mouse' && setBusy(true)} onPointerLeave={() => setBusy(false)}
      onPointerDown={(e) => { finger.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }; }} onPointerUp={(e) => lift(e.clientX, e.clientY)} onFocus={() => setBusy(true)} onBlur={() => setBusy(false)}>
      <div ref={box}>{cards.map((c, i) => {
        const place = placeOf(i, front, n);
        // A card further back is no link yet: it comes forward first. All games are links in the grid below.
        return <a key={c.id} href={`#/${c.id}`} className="card" data-lab={c.id} style={{ ...look(labOf(c.id)!), '--place': place, zIndex: n - place } as CSSProperties}
          {...(place ? { 'aria-hidden': true, tabIndex: -1 } : {})} onClick={(e) => { if (place) { e.preventDefault(); choose(i); } else chosen(); }}>
          <Card T={T} c={c} sizes="(min-width: 900px) 440px, 90vw" moving={moving === c.id} />
        </a>;
      })}</div>
    </section>
    <div className="turn">
      <button type="button" onClick={before}>{T.before}</button>
      <button type="button" onClick={() => setAuto(!auto)}>{auto ? T.hold : T.move}</button>
      <button type="button" onClick={forth}>{T.next}</button>
      <span className="only-read" role="status">{auto ? '' : T.labs[cards[front].id][0]}</span>
    </div>
  </>;
}
