import type { CSSProperties } from 'react';
import type { Lab } from '../engine/labs';

const files = import.meta.glob<string>('../pictures/*.webp', { eager: true, query: '?url', import: 'default' });
const file = (id: string, w: number) => files[`../pictures/${id}-${w}.webp`];
export const picture = (id: string) => ({ src: file(id, 800), srcSet: `${file(id, 800)} 800w, ${file(id, 1600)} 1600w` });
export const look = (l: Lab) => ({ '--accent': l.accent }) as CSSProperties;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
