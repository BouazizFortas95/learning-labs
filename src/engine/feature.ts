/** What the app knows about a game when it decides which card lies on top of the stack. */
export interface Standing { id: string; done: number; tasks: number; /** still open in the background */ paused: boolean; /** the game played last */ last: boolean }

/** The game on top of the stack when the app opens. The list is never empty and is in the usual order of the games. */
export function pick(labs: Standing[]): string {
  // TODO(human): choose which game lies on top. For now: the one played last, until all of it is done.
  const open = labs.filter((l) => l.done < l.tasks);
  return (open.find((l) => l.last) ?? open[0] ?? labs[0]).id;
}
/** Games that stay open: the one just chosen and the one before it. More would cost too much memory on a phone. */
export const keepOpen = (open: string[], id: string) => [id, ...open.filter((x) => x !== id)].slice(0, 2);
