import list from '../labs.json';

export interface Lab { id: string; /** published version, used by "npm run games -- --published" */ tag: string; /** missions, repairs and exams together, or algorithms */ tasks: number; /** the game's own colour, readable on a dark card */ accent: string }
const ACCENT: Record<string, string> = {
  'pc-building-simulator': '#ece7dc', 'network-simulator': '#5ba4ff', 'electronics-lab': '#3cdca0', 'logic-lab': '#ffa3ad',
  'robot-workshop': '#ff5a5f', 'smart-home-lab': '#b993ff', 'solar-power-lab': '#ffb52e',
  'digital-safety-lab': '#7ce3ee', 'algorithm-harbour': '#ff86dc',
};
export const LABS: Lab[] = list.map((l) => ({ ...l, accent: ACCENT[l.id] }));
export const labOf = (id: string) => LABS.find((l) => l.id === id);
/** "#/logic-lab" opens that game, anything else the start page. */
export const fromHash = (hash: string) => labOf(hash.replace(/^#\/?/, ''))?.id ?? null;
