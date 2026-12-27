/**
 * The stack of cards is a ring: only the number of the front card is stored, and every place follows from it.
 * Place 0 is in front, place 1 right behind it, and so on.
 */
export const placeOf = (card: number, front: number, n: number) => (((card - front) % n) + n) % n;
/** What a card does when the stack turns: it falls and goes to the back, comes up from the back to the front, or moves one place along. */
export type Move = 'fall' | 'rise' | 'shift';
export function moveOf(card: number, from: number, to: number, n: number, back = false): Move {
  if (back) return placeOf(card, to, n) < placeOf(from, to, n) ? 'rise' : 'shift';
  return placeOf(card, from, n) < placeOf(to, from, n) ? 'fall' : 'shift';
}

/** Times in milliseconds: how long a movement lasts, when the others follow the falling card, how far apart they start, when it slips behind them. */
export const TIME = { move: 1200, follow: 300, apart: 100, behind: 700, rest: 4500 };
/** The spring of the design (GSAP's "elastic.out(0.8, 0.6)"): past the goal once, then back to it. */
export const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2 ** (-10 * t) * Math.sin(((t - 0.1875) * 2 * Math.PI) / 0.75));
/** The same curve as CSS, so that the browser can move the cards without any script running. */
export const SPRING = `linear(${Array.from({ length: 41 }, (_, i) => +spring(i / 40).toFixed(4)).join(', ')})`;
