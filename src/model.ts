export type Kind = 'poster' | 'trip' | 'day' | 'timer' | 'wheel';
export type Data = Record<string, number | string>;
export const examples = {
  timer: 'Give me 12 minutes to focus',
  wheel: 'Choose between tacos, sushi, pizza or ramen',
  poster: 'Make me a poster for a late-night DJ set',
  trip: 'Help me pick a weekend getaway',
  day: 'Plan a perfect day in Chicago',
};
export const palettes = [
  ['Ember', '#ff5423', '#ff387c', '#ac75ff', '#ffcc71'],
  ['Tidal', '#3feeff', '#395aff', '#ca8cff', '#cefffa'],
  ['Citrus', '#dfff26', '#51ff9c', '#01bfa2', '#fcffad'],
  ['Candy', '#ff79ce', '#fb3aff', '#7e66ff', '#ffe2fc'],
  ['Silver', '#ffffff', '#bcbcbc', '#707070', '#fff'],
];
export const shapes = ['Orbit', 'Wave', 'Bloom'];
export const cities = [
  {
    city: 'Chicago',
    code: 'CHI',
    spots: ['Coffee in Wicker Park', 'Lakefront Trail', 'Art Institute', 'Dinner in the West Loop'],
    scores: [55, 100, 72],
  },
  {
    city: 'Marquette',
    code: 'MQT',
    spots: ['Coffee downtown', 'Presque Isle Park', 'Maritime Museum', 'Dinner on Third Street'],
    scores: [100, 47, 61],
  },
  {
    city: 'Milwaukee',
    code: 'MKE',
    spots: ['Brunch in Bay View', 'RiverWalk', 'Milwaukee Art Museum', 'Third Ward dinner'],
    scores: [63, 66, 100],
  },
];
export const names = ['Outdoors', 'Culture', 'Value'];
export function ranked(d: Data) {
  return cities
    .map((c, i) => ({
      ...c,
      i,
      score: Math.round(c.scores.reduce((sum, s, j) => sum + s * Number(d['w' + j]), 0) / 100),
    }))
    .sort((a, b) => b.score - a.score);
}
export const defaults: Record<Kind, Data> = {
  timer: { seconds: 720, left: 720, end: 0, label: 'Focus' },
  wheel: { choices: 'Tacos|Sushi|Pizza|Ramen', angle: 0, spinUntil: 0, minuteMode: 0 },
  poster: {
    face: 0,
    fonts: 0,
    series: 'SOUND SERIES',
    title: 'After Hours',
    subtitle: 'LATE NIGHT',
    line: 'DJ SET',
    from: '22:00',
    until: '04:00',
    motion: 0,
    speed: 1,
    playing: 0,
    shape: 0,
    palette: 0,
    twist: 58,
    density: 72,
  },
  trip: { w0: 40, w1: 42, w2: 18 },
  day: { place: '', stops: '', city: 0, start: 540, a: 60, b: 150, c: 150, d: 120 },
};
export const keys = ['a', 'b', 'c', 'd'];
export const durations = (d: Data) => keys.map((k) => Number(d[k]));
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(n, min));
export function stretch(d: Data, i: number, amount: number) {
  const times = durations(d);
  let delta = clamp(amount, 30 - times[i], 480 - 90 - times[i]);
  for (let j = 1; j < 4 && delta !== 0; j++) {
    const other = (i + j) % 4,
      change = Math.min(delta, times[other] - 30);
    times[other] -= change;
    times[i] += change;
    delta -= change;
  }
  return { ...d, ...Object.fromEntries(keys.map((k, j) => [k, times[j]])) };
}
export function remix(d: Data) {
  const rand = (n: number) => Math.floor(Math.random() * n);
  return {
    ...d,
    palette: (+d.palette + 1 + rand(4)) % 5,
    shape: (+d.shape + 1 + rand(2)) % 3,
    twist: rand(90) + 5,
    density: rand(70) + 20,
  };
}
export function minutes(value: string) {
  const n = Number(value.match(/^(\d{1,2})(?:\s*min(?:utes?)?)?$/i)?.[1]);
  return n >= 1 && n <= 60 ? n : 0;
}
export function wheelWinner(choices: string, angle: number) {
  const items = choices.split('|');
  return items[Math.round(((360 - (angle % 360)) * items.length) / 360) % items.length];
}
export type Result = { kind: Kind; data: Data; edit: boolean; reply: string };
const tips = {
  timer: 'Drag the outer ring to set the minutes, then press Start.',
  wheel: 'Add your own choices, then give the wheel a spin.',
  poster: 'Drag the artwork or ask for a change.',
  trip: 'Drag the dot toward what matters most. Watch the cities trade places.',
  day: 'Slide the dividers to stretch a stop. The rest of your day adjusts.',
};
export function interpret(input: string, prev?: Kind, live?: Data): Result | undefined {
  const q = input.trim().toLowerCase();
  const duration = q.match(/\b(\d{1,3})[ -]?(?:min(?:ute)?s?|m\b)/);
  const face = [
    /anton|condensed/,
    /fraunces|serif|retro|vintage|1970s/,
    /unbounded|geometric|futuristic/,
    /monoton|disco|striped/,
  ].findIndex((r) => r.test(q));
  const typeRequest = /\b(fonts?|typefaces?|typography|type options|type sampler)\b/.test(q);
  const list = input.match(
    /(?:between|pick from|choose from|wheel(?:\s+(?:of|for|with))?[: ]+)\s*(.+?)[.?!]*$/i,
  )?.[1];
  const choices = list
    ?.split(/\s*(?:,\s*(?:or |and )?|;|\bor\b|\band\b|\bvs\.?\b)\s*/i)
    .filter(Boolean)
    .map((x) => x.replaceAll('|', '').trim().slice(0, 20))
    .filter(Boolean)
    .slice(0, 8);
  const city = cities.findIndex((c) => q.includes(c.city.toLowerCase()));
  const poster =
    /\b(animate|animated|animation|poster[s]?|flyer|dj|album|artwork|graphic|cover|typography|art|design|mix(er)?|visual|gig|print|concert|rave)\b/.test(
      q,
    );
  const day =
    /\b(itinerary|schedule|plan my saturday|plan my sunday|timetable|day|afternoon|agenda|planner|morning|activities|plan (my|a|the) (time|visit))\b/.test(
      q,
    );
  const trip =
    /\b(getaway|weekend|vacation|trip|travel|compare|rank|destination|destinations|choose|pick|decision|cities|where (to|should|can)|escape|decide)\b/.test(
      q,
    );
  const explicit: Kind | undefined =
    (choices && choices.length > 1) || /\b(wheel|spin again|random picker|roulette)\b/.test(q)
      ? 'wheel'
      : /\b(timer|countdown|pomodoro|focus session)\b/.test(q) ||
          (duration && prev !== 'day' && !day)
        ? 'timer'
        : typeRequest || face >= 0
          ? 'poster'
          : poster && !(prev === 'day' && /art (museum|institute)|more (time for )?art/.test(q))
            ? 'poster'
            : day
              ? 'day'
              : trip
                ? 'trip'
                : undefined;
  const color = [
    /\bred\b|orange|warm|fire|hot|ember|sunset/,
    /blue|cool|ocean|tidal|\bice\b|aqua|teal/,
    /lime|green|citrus|yellow|acid/,
    /pink|purple|magenta|candy|violet/,
    /black|white|mono|silver|gray|grey/,
  ].findIndex((r) => r.test(q));
  const shape = [
    /orbit|circle|\brings?\b/,
    /wav|ribbon|\bflow\b/,
    /bloom|flower|floral|petal/,
  ].findIndex((r) => r.test(q));
  const preference = [
    /outdoor|nature|hike|hiking|trail|outside|scenery|park|lake|beach/,
    /culture|museum|nightlife|gallery|galleries|music/,
    /budget|value|cheap|money|afford|cost|save money|price/,
  ].findIndex((r) => r.test(q));
  const kind =
    explicit ??
    (color >= 0 || shape >= 0
      ? 'poster'
      : city >= 0
        ? 'day'
        : preference >= 0 && prev !== 'day'
          ? 'trip'
          : prev);
  if (!kind) return;
  if (
    kind === 'day' &&
    city < 0 &&
    /\b(?:day|visit|itinerary|afternoon|morning) (?:in|around|for) [a-z]+/.test(q) &&
    !/ for (?:me|us|the)\b/.test(q)
  )
    return;
  const tripPoster =
    (prev === 'trip' || prev === 'day') && /\b(this|it|trip|travel|city|there)\b/.test(q);
  const edit =
    kind === prev &&
    !!live &&
    !/\b(new|fresh|another poster)\b/.test(q) &&
    input !== examples[kind] &&
    !(kind === 'day' && city >= 0 && city !== live.city);
  let data = { ...(edit ? live : defaults[kind]) };
  let reply = tips[kind],
    changed = false;
  const reset = /\b(reset|start over|original)\b/.test(q);
  if (reset && edit && kind === 'wheel')
    return { kind, edit, data: { ...data, angle: 0, spinUntil: 0 }, reply: 'Ready to spin again.' };
  if (reset && edit && kind === 'timer')
    return {
      kind,
      edit,
      data: { ...data, left: data.seconds, end: 0 },
      reply: 'Ready when you are.',
    };
  if (reset && edit)
    return {
      kind,
      edit,
      data: { ...defaults[kind], ...(kind === 'day' ? { city: data.city } : {}) },
      reply: 'Back to the original settings.',
    };
  if (kind === 'timer') {
    if (duration || !edit || /minute|longer|shorter/.test(q)) {
      const amount = duration ? +duration[1] : /pomodoro/.test(q) ? 25 : 12;
      const seconds = clamp(
        edit && /add|more|longer|less|shorter/.test(q)
          ? +data.seconds + (/less|shorter/.test(q) ? -1 : 1) * amount * 60
          : amount * 60,
        60,
        3600,
      );
      Object.assign(data, { seconds, left: seconds, end: 0 });
      if (/break/.test(q)) data.label = 'Break';
      if (/stretch/.test(q)) data.label = 'Stretch';
      if (/focus/.test(q)) data.label = 'Focus';
      reply = 'Set for ' + seconds / 60 + ' minutes. Drag the outer ring to adjust.';
    }
    if (edit && /pause/.test(q) && data.end) {
      data.left = Math.max(0, Math.ceil((+data.end - Date.now()) / 1000));
      data.end = 0;
      reply = 'Paused.';
    }
    if (/\b(start|resume)\b/.test(q) && (!data.end || +data.end <= Date.now())) {
      data.end = Date.now() + (+data.left || +data.seconds) * 1000;
      reply = 'The countdown is running.';
    }
  } else if (kind === 'wheel') {
    if (choices && choices.length > 1)
      Object.assign(data, { choices: choices.join('|'), angle: 0, spinUntil: 0 });
    else if (edit && /^add /.test(q)) {
      const label = input.slice(4).trim().replaceAll('|', '').slice(0, 20);
      if (!label || String(data.choices).split('|').length >= 8) return;
      Object.assign(data, { choices: data.choices + '|' + label, angle: 0, spinUntil: 0 });
    } else if (edit && /spin|pick|choose/.test(q)) {
      const n = String(data.choices).split('|').length;
      data.angle =
        (Math.ceil(+data.angle / 360) + 5) * 360 - (Math.floor(Math.random() * n) * 360) / n;
      data.spinUntil = Date.now() + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1900);
      reply = 'The option under the pointer wins.';
    }
  } else if (kind === 'poster') {
    const title = input.match(
      /(?:call (?:it|this)|titled|called|rename (?:it )?(?:to )?|title(?: it| to)?|named)\s+["“']?(.+?)["”'.!]*$/i,
    )?.[1];
    if (title) data.title = title.trim().slice(0, 26);
    else if (city >= 0) data.title = cities[city].city;
    else if (prev === 'day' && live && tripPoster)
      data.title = live.place || cities[+live.city].city;
    else if (prev === 'trip' && live && tripPoster) data.title = ranked(live)[0].city;
    else if (/jazz/.test(q)) data.title = 'Blue Note';
    else if (/disco/.test(q)) data.title = 'Disco Fever';
    if (!edit && (city >= 0 || tripPoster)) {
      const start = prev === 'day' && live ? +live.start : 540;
      const clock = (t: number) =>
        String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
      Object.assign(data, {
        subtitle: 'MIDWEST',
        line: 'DAY TRIP',
        from: clock(start),
        until: clock(start + 480),
      });
    }
    if (/remix|surprise|random|shuffle|different/.test(q)) data = remix(data);
    if (color >= 0) data.palette = color;
    if (shape >= 0) data.shape = shape;
    if (/minimal|less busy|quieter|simpl|calm|clean|sparse/.test(q)) {
      data.density = 18;
      data.twist = 12;
    } else if (/wild|loud|crazy|busy|chaos|intense|bold/.test(q)) {
      data.density = 97;
      data.twist = 94;
    }
    for (const k of ['density', 'twist']) {
      const value = q.match(new RegExp(k + '(?: to| at| of)? +([0-9]+)'))?.[1];
      if (value) data[k] = clamp(+value, 0, 100);
      else if (q.includes(k) || (k === 'density' && /lines|dense/.test(q)))
        data[k] = clamp(+data[k] + (/less|lower|fewer|reduce/.test(q) ? -22 : 22), 0, 100);
    }
    if (edit)
      reply = title
        ? 'I changed the title.'
        : palettes[+data.palette][0] +
          ' palette, ' +
          shapes[+data.shape].toLowerCase() +
          ' form. Drag to fine-tune it.';
    if (typeRequest || face >= 0) {
      data.fonts = /hide|close/.test(q) ? 0 : 1;
      if (face >= 0) data.face = face;
      const sample = input.match(/(?:fonts?|typefaces?|type options) for ["“']?(.+?)["”']?$/i)?.[1];
      if (sample) data.title = sample.slice(0, 26);
      reply = data.fonts
        ? 'Pick a typeface below the poster, or edit the headline.'
        : 'I closed the type sampler.';
    }
    if (/animate|animation|motion|move|play|faster|slower|bring it to life|make it spin/.test(q)) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      data.motion = 1;
      data.playing = reduced && !live?.playing ? 0 : 1;
      if (q.includes('faster')) data.speed = 2;
      if (q.includes('slower')) data.speed = 0.5;
      reply = data.playing
        ? 'I added playback controls. Pause on a frame to save it.'
        : 'Press Play to start the animation.';
    }
    if (/pause|stop/.test(q) && data.motion) {
      data.playing = 0;
      reply = 'Paused. You can save this frame.';
    }
    if (/remove motion|make it still|static/.test(q)) {
      data.motion = 0;
      data.playing = 0;
      reply = 'Back to a still poster.';
    }
  } else if (kind === 'trip') {
    if (preference >= 0) for (let j = 0; j < 3; j++) data['w' + j] = preference === j ? 80 : 10;
    if (/equal|balance|even/.test(q)) Object.assign(data, { w0: 33, w1: 34, w2: 33 });
    if (edit) reply = ranked(data)[0].city + ' takes the top spot with these priorities.';
  } else {
    if (city >= 0) data.city = city;
    else if (prev === 'trip' && live) data.city = ranked(live)[0].i;
    const at = q.match(/\b(?:start|begin|from|at)\b\D{0,9}(\d{1,2})(?::(\d\d))?\s*(am|pm)?/);
    if (at)
      data.start = clamp(
        ((+at[1] % 12) + (at[3] === 'pm' || +at[1] >= 12 ? 12 : 0)) * 60 +
          Math.min(59, +(at[2] || 0)),
        360,
        900,
      );
    else if (/later|sleep in/.test(q)) data.start = Math.min(900, +data.start + 60);
    else if (/earl/.test(q)) data.start = Math.max(360, +data.start - 60);
    const stop = /coffee|brunch|breakfast/.test(q)
      ? 0
      : /dinner|\beat\b|food|meal/.test(q)
        ? 3
        : preference === 0
          ? 1
          : preference === 1 || /\bart\b/.test(q)
            ? 2
            : -1;
    if (stop >= 0) {
      const num = q.match(/(\d+(?:\.\d+)?)\s*(min|hour|hr|h\b)/);
      const minutes = num
        ? Math.round((+num[1] * (num[2] === 'min' ? 1 : 60)) / 15) * 15
        : /half/.test(q)
          ? 30
          : /two hours/.test(q)
            ? 120
            : 60;
      data = stretch(data, stop, /less|shorter|cut|reduce/.test(q) ? -minutes : minutes);
    }
    if (edit) reply = 'I moved the stops around to keep your day at eight hours.';
  }
  changed = Object.keys(data).some((k) => data[k] !== live?.[k]);
  if (!changed && edit && !explicit) {
    if (preference < 0 && color < 0 && shape < 0 && !typeRequest) return;
    reply = 'That setting is already in place.';
  }
  if (!explicit && !edit && color < 0 && shape < 0 && city < 0 && preference < 0) return;
  return { kind, data, edit, reply };
}
