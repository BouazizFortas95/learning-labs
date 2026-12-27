import type { Standing } from '../engine/feature';
import { labOf } from '../engine/labs';
import type { Lang } from '../engine/saved';
import { fill, type Dict } from '../i18n';
import Card from './Card';
import { look } from './look';
import Stack from './Stack';

/** Both parts of the page show every game. The app remembers in which of them a game was chosen, to return to that card. */
export type Part = 'stack' | 'grid';
interface Props { T: Dict; cards: Standing[]; last: string | null; front: number; setFront: (n: number) => void; away: boolean; moving: { id: string; part: Part } | null; chosen: (p: Part) => void; setLang: (l: Lang) => void }

export default function Home({ T, cards, last, front, setFront, away, moving, chosen, setLang }: Props) {
  const tasks = cards.reduce((n, c) => n + c.tasks, 0), done = cards.reduce((n, c) => n + c.done, 0), within = (p: Part) => (moving?.part === p ? moving.id : null);
  return <div className="home" inert={away}>
    <main className="first">
      <div className="top">
        <span className="name"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" /><path d="M17 11h12v13M14 14h12v13M11 17h12v12H11z" /></svg>{T.title}</span>
        <button type="button" lang={T.otherLang} onClick={() => setLang(T.otherLang as Lang)}>{T.other}</button>
      </div>
      <div className="say">
        <p className="kind">{T.kind}</p>
        <h1>{T.head[0]} <span>{T.head[1]}</span></h1>
        <p className="line-of-text">{T.line}</p>
      </div>
      <Stack T={T} cards={cards} front={front} setFront={setFront} away={away} moving={within('stack')} chosen={() => chosen('stack')} />
      <div className="act">
        <div className="buttons">
          <button type="button" className="main" onClick={() => { const e = document.getElementById('all')!; e.scrollIntoView(); e.focus({ preventScroll: true }); }}>{T.see}</button>
          {last && <a href={`#/${last}`} onClick={() => chosen('stack')}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M10 8v8l6-4z" /></svg>{fill(T.go, { name: T.labs[last][0] })}</a>}
        </div>
        <dl><div><dt>{T.labsWord}</dt><dd>{cards.length}</dd></div><div><dt>{T.tasksWord}</dt><dd>{tasks}</dd></div></dl>
      </div>
      <div className="state"><p>{T.progress}</p><p className={done ? 'some' : ''}>{done ? fill(done < tasks ? T.some : T.all, { done, n: tasks }) : T.none}</p></div>
    </main>
    <section className="all" id="all" tabIndex={-1} aria-labelledby="all-name">
      <h2 id="all-name">{T.grid}</h2>
      <ul>{cards.map((c, i) => <li key={c.id}><a href={`#/${c.id}`} className="card" data-lab={c.id} style={look(labOf(c.id)!)} onClick={() => chosen('grid')}>
        <Card T={T} c={c} sizes={i ? '(min-width: 1000px) 33vw, (min-width: 640px) 50vw, 100vw' : '(min-width: 1000px) 66vw, 100vw'} moving={within('grid') === c.id} />
      </a></li>)}</ul>
    </section>
  </div>;
}
