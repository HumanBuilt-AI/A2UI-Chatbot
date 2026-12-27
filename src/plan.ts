import { z } from 'zod';
import {
  defaults,
  clamp,
  ranked,
  interpret,
  minutes,
  wheelWinner,
  type Data,
  type Kind,
  type Result,
} from './model';
import { families, family, fields, links, parts, pairs, type Recipe } from './catalog';

const plan = z
  .object({
    mode: z.enum(['create', 'edit', 'help']),
    name: z.string().max(100),
    parts: z.array(z.enum(parts)).max(parts.length),
    links: z.array(z.enum(links)).max(links.length),
    reply: z.string().max(500),
    changes: z.array(z.object({ field: z.enum(fields), value: z.string().max(250) })).max(25),
  })
  .strict();
type Plan = z.infer<typeof plan>;
export type Composition = Result & { recipe?: Recipe };

function selectData(kind: Kind, data: Data) {
  return Object.fromEntries(Object.keys(defaults[kind]).map((k) => [k, data[k]]));
}

function populate(kind: Kind, card: Plan, current?: Data): Data {
  const edit = !!current;
  const d = current ? selectData(kind, current) : { ...defaults[kind] };
  const input = Object.fromEntries(card.changes.map((c) => [c.field, c.value.trim()]));
  const number = (key: string, min: number, max: number) =>
    clamp(Math.round(z.coerce.number().finite().parse(input[key])), min, max);
  const options = (key: string, names: string[]) => {
    const i = names.findIndex((n) => n === input[key]?.toLowerCase());
    if (i !== -1) d[key] = i;
  };
  const copy = (key: string, max: number) => {
    if (input[key]) d[key] = Array.from(input[key]).slice(0, max).join('');
  };
  if (kind === 'poster') {
    if (!edit) d.series = 'SAY / PLAY';
    copy('title', 26);
    copy('subtitle', 14);
    copy('line', 18);
    copy('from', 10);
    copy('until', 10);
    options('face', ['anton', 'fraunces', 'unbounded', 'monoton']);
    options('shape', ['orbit', 'wave', 'bloom']);
    options('palette', ['ember', 'tidal', 'citrus', 'candy', 'silver']);
    for (const k of ['twist', 'density']) if (input[k]) d[k] = number(k, 0, 100);
    d.fonts = Number(card.parts.includes('TypeSampler'));
    const motion = Number(card.parts.includes('Playback'));
    if (motion !== d.motion) {
      d.motion = motion;
      d.playing = motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
    }
    if (['0.5', '1', '2'].includes(input.speed)) d.speed = +input.speed;
  } else if (kind === 'wheel') {
    if (input.choices) {
      const entries = input.choices
        .split('|')
        .map((x) => x.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 8);
      if (entries.length < 2) throw Error('Missing choices');
      if (entries.join('|') !== d.choices)
        Object.assign(d, { choices: entries.join('|'), angle: 0, spinUntil: 0 });
    } else if (!edit) throw Error('No options');
  } else if (kind === 'timer') {
    if (input.minutes) {
      const seconds = number('minutes', 1, 60) * 60;
      Object.assign(d, { seconds, left: seconds, end: 0 });
    }
    copy('label', 20);
  } else if (kind === 'trip') {
    const i = ['nature', 'culture', 'value'].indexOf(input.priority);
    if (i >= 0) for (let j = 0; j < 3; j++) d['w' + j] = i === j ? 80 : 10;
    if (input.priority === 'balance') Object.assign(d, { w0: 33, w1: 34, w2: 33 });
  } else {
    if (input.start) d.start = number('start', 360, 900);
    copy('place', 18);
    if (input.stops) {
      const stops = input.stops.split('|').map((x) => x.trim().slice(0, 24));
      if (stops.length !== 4 || stops.some((x) => !x)) throw Error('Missing stops');
      d.stops = stops.join('|');
    } else if (!edit && !card.links.includes('cityDay')) throw Error('No itinerary');
    if (input.durations) {
      const mins = input.durations.split('|').map(Number);
      if (
        mins.length === 4 &&
        mins.every((n) => Number.isInteger(n) && n >= 30) &&
        mins.reduce((a, b) => a + b, 0) === 480
      )
        Object.assign(d, { a: mins[0], b: mins[1], c: mins[2], d: mins[3] });
    }
  }
  return d;
}

// Only the catalog can supply node names, state bindings and behavior.
export function compose(raw: unknown, previous?: Recipe, live?: Data): Composition | string {
  const card = plan.parse(raw);
  if (card.mode === 'help') return card.reply;
  const chosen = [...new Set(card.parts)];
  if (!chosen.length) throw Error('Empty composition');
  for (const kind of ['timer', 'wheel', 'trip'] as const) {
    const [view, controls] = pairs[kind];
    if (chosen.includes(controls) && !chosen.includes(view))
      chosen.splice(chosen.indexOf(controls), 0, view);
    if (chosen.includes(view) && !chosen.includes(controls)) chosen.push(controls);
  }
  if (chosen.some((p) => family(p) === 'poster') && !chosen.includes('Artwork')) {
    chosen.splice(
      chosen.findIndex((p) => family(p) === 'poster'),
      0,
      'Artwork',
    );
  }
  const recipe: Recipe = {
    name: card.name.trim().slice(0, 40),
    parts: chosen,
    links: [...new Set(card.links)],
  };
  const kinds = families(recipe);
  const edit = card.mode === 'edit' && !!previous && !!live;
  const data: Data = {};
  for (const k of kinds) {
    Object.assign(
      data,
      populate(k, card, edit && families(previous).includes(k) ? live : undefined),
    );
  }
  const endpoints = {
    wheelTitle: ['wheel', 'poster'],
    wheelLabel: ['wheel', 'timer'],
    wheelMinutes: ['wheel', 'timer'],
    cityTitle: ['trip', 'poster'],
    cityDay: ['trip', 'day'],
  } satisfies Record<Recipe['links'][number], Kind[]>;
  if (
    recipe.links.some((link) => endpoints[link].some((k) => !kinds.includes(k))) ||
    (recipe.links.includes('wheelTitle') && recipe.links.includes('cityTitle'))
  )
    throw Error('Invalid connection');
  if (kinds.includes('wheel')) data.minuteMode = Number(recipe.links.includes('wheelMinutes'));
  if (data.minuteMode && !String(data.choices).split('|').every(minutes))
    throw Error('Expected minute choices');
  Object.assign(data, cityChanges(recipe, data));
  if (data.angle && +data.spinUntil <= Date.now()) {
    const added = recipe.links.filter((link) => !edit || !previous.links.includes(link));
    Object.assign(data, spinChanges({ ...recipe, links: added }, data));
  }
  return { recipe, kind: kinds[0], edit, data, reply: card.reply.slice(0, 175) };
}

export function cityChanges(recipe: Recipe, data: Data): Data {
  if (!recipe.links.some((link) => link.startsWith('city'))) return {};
  const winner = ranked(data)[0];
  return {
    ...(recipe.links.includes('cityTitle') ? { title: winner.city } : {}),
    ...(recipe.links.includes('cityDay') ? { city: winner.i, place: '', stops: '' } : {}),
  };
}
export function spinChanges(recipe: Recipe, data: Data): Data {
  const winner = wheelWinner(String(data.choices), +data.angle);
  const seconds = minutes(winner) * 60;
  return {
    ...(recipe.links.includes('wheelTitle') ? { title: winner } : {}),
    ...(recipe.links.includes('wheelLabel') ? { label: winner } : {}),
    ...(recipe.links.includes('wheelMinutes') && seconds ? { seconds, left: seconds, end: 0 } : {}),
  };
}

// Direct controls and local shortcuts edit one family inside the existing surface.
export function local(
  prompt: string,
  recipe?: Recipe,
  live?: Data,
  source?: Kind,
): Composition | undefined {
  if (!recipe || !live) return interpret(prompt);
  const kinds = families(recipe);
  const hint = source ?? interpret(prompt)?.kind;
  const target = hint && kinds.includes(hint) ? hint : kinds[0];
  const result = interpret(prompt, target, selectData(target, live));
  if (!result?.edit) return result;
  const data = { ...live, ...result.data };
  if (data.minuteMode && !String(data.choices).split('|').every(minutes)) return;
  let next = recipe;
  if (target === 'poster') {
    const parts = recipe.parts.filter(
      (p) => (p !== 'Playback' || data.motion) && (p !== 'TypeSampler' || data.fonts),
    );
    if (data.fonts && !parts.includes('TypeSampler')) parts.push('TypeSampler');
    if (data.motion && !parts.includes('Playback')) parts.push('Playback');
    next = { ...recipe, parts };
  }
  return { ...result, kind: family(next.parts[0]), recipe: next, data };
}
