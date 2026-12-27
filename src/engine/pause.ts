/**
 * Pauses a game in its frame without the game knowing about this app. All games stop their clock while
 * "document.hidden" is true, as it is in a tab in the background, so the app makes it true. A browser also stops
 * drawing in such a tab, but not in a hidden frame, so the app holds the next picture back until the game is wanted
 * again. Sound would go on too, so the app remembers the sound contexts a game creates and halts them.
 */
type Sound = { suspend: () => Promise<void>; resume: () => Promise<void> };
type Frame = Window & { AudioContext: new (...a: never[]) => Sound };
interface Grip { asleep: boolean; sounds: Sound[]; waiting: Map<number, FrameRequestCallback>; draw: Window['requestAnimationFrame'] }
const grips = new WeakMap<Document, Grip>();

/** To be called when the game has loaded. Games create their sound at the first click, so it is early enough. */
export function hold(win: Window) {
  const w = win as Frame, doc = w.document; if (grips.has(doc)) return;
  const draw = w.requestAnimationFrame.bind(w), stop = w.cancelAnimationFrame.bind(w), Real = w.AudioContext;
  const grip: Grip = { asleep: false, sounds: [], waiting: new Map(), draw }; grips.set(doc, grip);
  if (Real) w.AudioContext = class extends Real { constructor(...a: never[]) { super(...a); grip.sounds.push(this); } };
  // Held pictures get numbers below zero, so that they cannot be mixed up with those of the browser.
  let n = 0; w.requestAnimationFrame = (f) => { if (!grip.asleep) return draw(f); grip.waiting.set(--n, f); return n; };
  w.cancelAnimationFrame = (id) => { if (!grip.waiting.delete(id)) stop(id); };
  const real = () => document.hidden;
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => grip.asleep || real() });
  Object.defineProperty(doc, 'visibilityState', { configurable: true, get: () => (grip.asleep || real() ? 'hidden' : 'visible') });
}
export function setAsleep(win: Window, asleep: boolean) {
  const grip = grips.get(win.document); if (!grip || grip.asleep === asleep) return; grip.asleep = asleep;
  grip.sounds.forEach((s) => void (asleep ? s.suspend() : s.resume()).catch(() => undefined));
  if (!asleep) { const held = [...grip.waiting.values()]; grip.waiting.clear(); held.forEach((f) => grip.draw(f)); }
  win.document.dispatchEvent(new Event('visibilitychange'));
}
