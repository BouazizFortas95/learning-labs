import { useEffect, useRef, useState } from 'react';
import type { Lab } from '../engine/labs';
import { hold, setAsleep } from '../engine/pause';
import { fill, type Dict } from '../i18n';
import { look, picture } from './look';

/** One open game. Behind the grid it stays as it is, but paused. */
export default function Player({ lab, T, front }: { lab: Lab; T: Dict; front: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null), box = useRef<HTMLDivElement>(null), name = T.labs[lab.id][0];
  const [state, setState] = useState<'opening' | 'ready' | 'failed'>('opening'), [tries, setTries] = useState(0), [full, setFull] = useState(false);

  const loaded = () => {
    // An error page has no game in it, and the one of the browser itself cannot be looked into at all.
    let win: Window | null = null, root: HTMLElement | null = null; try { win = frame.current?.contentWindow ?? null; root = win?.document.getElementById('root') ?? null; } catch { /* not a page of this app */ }
    if (!win || !root) { setState('failed'); return; }
    hold(win);
    // The page can arrive without its program. Only a game that shows something has started.
    const look = (left: number) => { if (frame.current?.contentWindow !== win) return; if (root.childElementCount) setState('ready'); else if (left) setTimeout(look, 100, left - 1); else setState('failed'); };
    look(40);
  };
  useEffect(() => { const w = frame.current?.contentWindow; if (state !== 'ready' || !w) return; setAsleep(w, !front); if (front) w.focus(); }, [front, state]);
  useEffect(() => { const f = () => setFull(document.fullscreenElement === box.current); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  // The way back to the grid must not end in a full screen that shows nothing.
  useEffect(() => { if (!front && document.fullscreenElement === box.current) void document.exitFullscreen(); }, [front]);

  return <div className="player" ref={box} hidden={!front} style={look(lab)}>
    <nav>
      <a href="#/"><svg className="turn-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.500 4 6.500 10l6 6" /></svg>{T.back}</a>
      <h1>{name}</h1>
      {document.fullscreenEnabled && <button type="button" aria-label={full ? T.small : T.full} title={full ? T.small : T.full} onClick={() => void (full ? document.exitFullscreen() : box.current!.requestFullscreen())}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={full ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'} /></svg></button>}
    </nav>
    <div className="stage" style={front ? { viewTransitionName: 'picture' } : undefined}>
      {state !== 'failed' && <iframe key={tries} ref={frame} src={`${import.meta.env.BASE_URL}games/${lab.id}/index.html`} title={name} allow="fullscreen; autoplay" onLoad={loaded} />}
      <div className={state === 'ready' ? 'poster gone' : 'poster'}>
        <img {...picture(lab.id)} sizes="100vw" alt="" />
        {state === 'opening' && <p role="status">{fill(T.opening, { name })}</p>}
        {state === 'failed' && <div role="alert"><p>{fill(T.failed, { name })} {import.meta.env.DEV ? T.failedDev : T.failedHow}</p><button type="button" onClick={() => { setTries((n) => n + 1); setState('opening'); }}>{T.again}</button></div>}
      </div>
    </div>
  </div>;
}
