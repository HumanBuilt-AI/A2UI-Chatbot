import { createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react';
import {
  Catalog,
  MessageProcessor,
  peekValue,
  type ActionPayload,
  type ComponentApi,
  type FunctionApi,
  type FunctionImplementation,
} from '@a2ui/web_core/v1_0';
import { useRef, type ReactNode, type FC } from 'react';
import { Artwork, PosterTools, Phase, Playback } from './Poster';
import { CompassPad, Ranking, Timeline, Stops } from './Travel';
import { TypeSampler } from './type';
import { TimeDial, TimerControls, Wheel, WheelControls } from './round';
import { defaults, type Data, type Kind } from './model';

import { pairs, family, families, type Recipe, type Part } from './catalog';
import { cityChanges, spinChanges } from './plan';

// Full-width tools break the flow. The remaining parts share rows in model order.
function rows(parts: Part[]) {
  const remaining = parts.filter((p) => p !== 'PosterTools');
  const wide = (part: Part) =>
    ['Timeline', 'Stops', 'Playback', 'TypeSampler'].includes(part) ||
    (part === 'Artwork' && parts.includes('PosterTools'));
  const result: Part[][] = [];
  while (remaining.length) {
    const first = remaining.shift()!;
    const row: Part[] = [first];
    if (first === 'Artwork' && parts.includes('PosterTools')) row.push('PosterTools');
    else if (!wide(first) && remaining.length && !wide(remaining[0])) row.push(remaining.shift()!);
    result.push(row);
  }
  return result;
}
function Instrument({
  props,
  buildChild,
}: {
  props: { layout: string; parts: string[]; pending: boolean };
  buildChild: (id: string) => ReactNode;
}) {
  const phase = useRef(0);
  const content = (
    <>
      {props.parts.map((id) => buildChild(id))}
      {props.pending && (
        <div className="assembling" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>
      )}
    </>
  );
  if (props.layout.startsWith('lineup')) return <div className={props.layout}>{content}</div>;
  return (
    <Phase.Provider value={phase}>
      <section className={'instrument ' + props.layout}>{content}</section>
    </Phase.Provider>
  );
}
const views = {
  TypeSampler,
  TimeDial,
  TimerControls,
  Wheel,
  WheelControls,
  Instrument,
  Playback,
  Artwork,
  PosterTools,
  CompassPad,
  Ranking,
  Timeline,
  Stops,
};
const catalogId = 'https://genui.local/catalog.json';
const ref = (name: string) => ({
  $ref: 'https://a2ui.org/specification/v1_0/common_types.json#/$defs/' + name,
});
const fields = (kind: Kind) =>
  Object.fromEntries(
    Object.entries(defaults[kind]).map(([k, v]) => [
      k,
      ref(typeof v === 'number' ? 'DynamicNumber' : 'DynamicString'),
    ]),
  );
function schema(name: string, fields: Record<string, object>) {
  return {
    type: 'object',
    properties: { component: { const: name }, ...fields },
    required: ['component', ...Object.keys(fields)],
  };
}
const string = { type: 'string' };
const document = {
  catalogId,
  protocolVersion: '1.0',
  components: {
    Instrument: schema('Instrument', {
      layout: string,
      parts: ref('ChildList'),
      pending: { type: 'boolean' },
    }),
    TypeSampler: schema('TypeSampler', {
      face: ref('DynamicNumber'),
      title: ref('DynamicString'),
      action: ref('Action'),
    }),
    Playback: schema('Playback', { playing: ref('DynamicNumber'), speed: ref('DynamicNumber') }),
    ...Object.fromEntries(
      Object.entries(pairs).flatMap(([kind, pair]) =>
        pair.map((name, i) => [
          name,
          schema(name, {
            ...fields(kind as Kind),
            ...(i === 1 && ['poster', 'trip', 'day'].includes(kind)
              ? { action: ref('Action') }
              : {}),
          }),
        ]),
      ),
    ),
  },
};
const apis = Catalog.fromJson(document) as Catalog<ComponentApi, FunctionApi>;
// The runtime schema is the boundary between SDK-resolved props and each typed view.
const entries = Array.from(apis.components, ([name, api]) =>
  createComponentImplementation(api, views[name as keyof typeof views] as FC<any>),
);
const catalog = apis.withEntries(entries, []) as unknown as Catalog<
  ReactCatalogComponent,
  FunctionImplementation
>;

const actions: Partial<Record<Part, string>> = {
  TypeSampler: 'toggleFonts',
  PosterTools: 'toggleFonts',
  Ranking: 'planWinner',
  Stops: 'printDay',
};
function component(id: Part) {
  const keys =
    id === 'TypeSampler'
      ? ['face', 'title']
      : id === 'Playback'
        ? ['playing', 'speed']
        : Object.keys(defaults[family(id)]);
  const bindings = Object.fromEntries(keys.map((k) => [k, { '@path': '/' + k }]));
  const name = actions[id];
  return { id, component: id, ...bindings, ...(name ? { action: { event: { name } } } : {}) };
}
function layout(recipe: Recipe, ready = true) {
  const kinds = families(recipe);
  const mixed =
    kinds.length > 1 || (kinds[0] === 'poster' && !recipe.parts.includes('PosterTools'));
  const instrument = (id: string, layout: string, parts: string[], pending: boolean) => ({
    id,
    component: 'Instrument',
    layout,
    parts,
    pending,
  });
  if (!mixed) {
    const parts = ready ? recipe.parts : recipe.parts.slice(0, 1);
    return [instrument('root', kinds[0], parts, !ready), ...parts.map(component)];
  }
  // Compile rows before the SDK resolves child references into opaque instance IDs.
  const groups = rows(recipe.parts);
  const children = (ready ? groups : groups.slice(0, 1)).map((row) => {
    const style = row.includes('PosterTools') ? 'poster' : row.length === 1 ? 'solo' : 'duo';
    return instrument(
      'row' + row[0],
      'lineup ' + style,
      ready ? row : row.slice(0, 1),
      !ready && row.length > 1,
    );
  });
  return [
    instrument(
      'root',
      'mix',
      children.map((c) => c.id),
      false,
    ),
    ...children,
    ...children.flatMap((c) => c.parts.map((p) => component(p as Part))),
  ];
}
export class Chat {
  processor: MessageProcessor<ReactCatalogComponent>;
  messages: { id: string; payload: object }[] = [];
  constructor(action: (payload: ActionPayload) => void) {
    this.processor = new MessageProcessor<ReactCatalogComponent>([catalog], (event) => {
      this.messages.push({ id: event.surfaceId, payload: { action: event } });
      action(event);
    });
  }
  apply(message: object) {
    const errors = this.processor.processMessagesWithErrors([message]);
    if (errors.length) throw Error(JSON.stringify(errors));
    const { surfaceId } = Object.values(message).find((v) => v?.surfaceId);
    this.messages.push({ id: surfaceId, payload: structuredClone(message) });
  }
  private pending = new Map<string, () => void>();
  finish(id: string) {
    this.pending.get(id)?.();
    this.pending.delete(id);
  }
  private recipes = new Map<string, Recipe>();
  private render(surfaceId: string, recipe: Recipe, ready = true) {
    this.apply({
      version: '1.0',
      updateComponents: { surfaceId, components: layout(recipe, ready) },
    });
  }
  create(recipe: Recipe, data: Data) {
    const surfaceId = family(recipe.parts[0]) + '-' + (this.processor.getSurfaces().size + 1);
    this.apply({
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId,
        dataModel: { ...data },
        components: layout(recipe, false),
      },
    });
    this.pending.set(surfaceId, () => this.render(surfaceId, recipe));
    this.recipes.set(surfaceId, recipe);
    this.connect(surfaceId);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.finish(surfaceId);
    return surfaceId;
  }
  replay(id: string) {
    this.finish(id);
    const recipe = this.recipes.get(id)!;
    this.render(id, recipe, false);
    this.pending.set(id, () => this.render(id, recipe));
  }
  read(id: string): Data {
    const signal = this.processor.getSurface(id)!.dataModel.getSignal<Data>('/');
    return { ...peekValue(signal) };
  }
  private patch(surfaceId: string, changes: Data) {
    const old = this.read(surfaceId);
    for (const [key, value] of Object.entries(changes))
      if (value !== old[key])
        this.apply({ version: '1.0', updateDataModel: { surfaceId, path: '/' + key, value } });
  }
  // Coalesce the pad's three writes and let the wheel stop before revealing its result.
  private connect(id: string) {
    const model = this.processor.getSurface(id)!.dataModel;
    let spin: ReturnType<typeof setTimeout> | undefined;
    let queued = false;
    for (const key of ['w0', 'w1', 'w2'])
      model.subscribe('/' + key, () => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
          queued = false;
          this.patch(id, cityChanges(this.recipes.get(id)!, this.read(id)));
        });
      });
    model.subscribe<number>('/spinUntil', (end) => {
      clearTimeout(spin);
      if (!end) return;
      spin = setTimeout(
        () => {
          const data = this.read(id);
          if (data.angle && data.spinUntil === end)
            this.patch(id, spinChanges(this.recipes.get(id)!, data));
        },
        Math.max(0, end - Date.now()),
      );
    });
  }
  update(surfaceId: string, data: Data, recipe: Recipe) {
    this.finish(surfaceId);
    const old = this.recipes.get(surfaceId)!;
    this.recipes.set(surfaceId, recipe);
    if (families(old).some((k) => !families(recipe).includes(k))) {
      this.apply({ version: '1.0', updateDataModel: { surfaceId, path: '/', value: { ...data } } });
    } else this.patch(surfaceId, data);
    if (old.parts.join() !== recipe.parts.join()) this.render(surfaceId, recipe);
  }
}
