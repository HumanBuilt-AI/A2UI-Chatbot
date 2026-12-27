import { z } from 'zod';
import { defaults, clamp, type Data, type Kind, type Result } from './model';
const plan = z.object({
  kind: z.enum(['poster', 'day', 'trip', 'wheel', 'timer', 'help']),
  edit: z.boolean(),
  reply: z.string().max(500),
  changes: z.array(z.object({ field: z.string().max(20), value: z.string().max(250) })).max(25),
});
export function compose(raw: unknown, kind?: Kind, current?: Data): Result | string {
  const card = plan.parse(raw);
  if (card.kind === 'help') return card.reply;
  const edit = card.edit && card.kind === kind && !!current;
  const d: Data = { ...(edit ? current : defaults[card.kind]) };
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
  if (card.kind === 'poster') {
    copy('title', 26);
    copy('subtitle', 14);
    copy('line', 14);
    copy('from', 10);
    copy('until', 10);
    options('face', ['anton', 'fraunces', 'unbounded', 'monoton']);
    options('shape', ['orbit', 'wave', 'bloom']);
    options('palette', ['ember', 'tidal', 'citrus', 'candy', 'silver']);
    for (const k of ['twist', 'density']) if (input[k]) d[k] = number(k, 0, 100);
    for (const k of ['motion', 'fonts'])
      if (input[k]) d[k] = /^(yes|true|1)$/i.test(input[k]) ? 1 : 0;
    if (input.motion)
      d.playing = d.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
    if (['0.5', '1', '2'].includes(input.speed)) d.speed = +input.speed;
  } else if (card.kind === 'wheel') {
    if (input.choices) {
      const entries = input.choices
        .split('|')
        .map((x) => x.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 8);
      if (entries.length < 2) throw Error('Missing choices');
      Object.assign(d, { choices: entries.join('|'), angle: 0, until: 0 });
    } else if (!edit) throw Error('No options');
  } else if (card.kind === 'timer') {
    if (input.minutes) {
      const seconds = number('minutes', 1, 60) * 60;
      Object.assign(d, { seconds, left: seconds, end: 0 });
    }
    copy('label', 12);
  } else if (card.kind === 'trip') {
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
    } else if (!edit) throw Error('No itinerary');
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
  return { kind: card.kind, edit, reply: card.reply.slice(0, 175), data: d };
}
