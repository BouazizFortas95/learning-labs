import type { Standing } from '../engine/feature';
import { LABS } from '../engine/labs';
import { fill, type Dict } from '../i18n';
import { picture } from './look';

/** What is on a card, the same in the stack and in the grid. */
export default function Card({ T, c, sizes, moving }: { T: Dict; c: Standing; sizes: string; moving: boolean }) {
  const [name, text] = T.labs[c.id], number = LABS.findIndex((l) => l.id === c.id) + 1;
  return <>
    <span className="pic" style={moving ? { viewTransitionName: 'picture' } : undefined}><img {...picture(c.id)} sizes={sizes} alt="" draggable={false} /></span>
    <div className="text">
      <h3>{name}</h3><b aria-hidden="true">{String(number).padStart(2, '0')}</b>
      <p>{text}</p>
      <span className="line" aria-hidden="true"><i style={{ inlineSize: `${(c.done / c.tasks) * 100}%` }} /></span>
      <div className="facts">
        <span className="go"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.500 1v10l8-5z" /></svg>{c.done > 0 || c.paused ? T.resume : T.start}</span>
        {c.paused && <span>{T.paused}</span>}
        <span>{fill(c.done === 0 ? T.tasks : c.done < c.tasks ? T.some : T.all, { done: c.done, n: c.tasks })}</span>
      </div>
    </div>
  </>;
}
