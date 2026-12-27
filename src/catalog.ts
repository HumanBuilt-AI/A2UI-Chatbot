import type { Data, Kind } from './model';

export const parts = [
  'Artwork',
  'PosterTools',
  'TypeSampler',
  'Playback',
  'TimeDial',
  'TimerControls',
  'Wheel',
  'WheelControls',
  'CompassPad',
  'Ranking',
  'Timeline',
  'Stops',
] as const;
export type Part = (typeof parts)[number];
export const links = ['wheelTitle', 'wheelLabel', 'wheelMinutes', 'cityTitle', 'cityDay'] as const;
export type Link = (typeof links)[number];
export type Recipe = { name: string; parts: Part[]; links: Link[] };

export const pairs = {
  poster: ['Artwork', 'PosterTools'],
  timer: ['TimeDial', 'TimerControls'],
  wheel: ['Wheel', 'WheelControls'],
  trip: ['CompassPad', 'Ranking'],
  day: ['Timeline', 'Stops'],
} satisfies Record<Kind, [Part, Part]>;
export function family(part: Part): Kind {
  return (
    (Object.keys(pairs) as Kind[]).find((k) => (pairs[k] as Part[]).includes(part)) ?? 'poster'
  );
}
export const families = (recipe: Recipe) => [...new Set(recipe.parts.map(family))];
export function preset(kind: Kind, data: Data): Recipe {
  const parts: Part[] = [...pairs[kind]];
  if (data.fonts) parts.push('TypeSampler');
  if (data.motion) parts.push('Playback');
  return { name: '', parts, links: [] };
}
export const fields = [
  'title',
  'subtitle',
  'line',
  'from',
  'until',
  'face',
  'palette',
  'shape',
  'twist',
  'density',
  'speed',
  'minutes',
  'label',
  'choices',
  'place',
  'stops',
  'start',
  'durations',
  'priority',
] as const;
