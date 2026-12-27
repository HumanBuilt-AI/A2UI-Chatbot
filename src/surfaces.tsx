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

function Instrument({
  props,
  buildChild,
}: {
  props: { layout: Kind; first: string; second?: string; extra?: string; samples?: string };
  buildChild: (id: string) => ReactNode;
}) {
  const phase = useRef(0);
  return (
    <Phase.Provider value={phase}>
      <section className={'instrument ' + props.layout}>
        {buildChild(props.first)}
        {props.second ? (
          buildChild(props.second)
        ) : (
          <div className="assembling" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        {props.samples && buildChild(props.samples)}
        {props.extra && buildChild(props.extra)}
      </section>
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
const pairs: Record<Kind, [string, string]> = {
  timer: ['TimeDial', 'TimerControls'],
  wheel: ['Wheel', 'WheelControls'],
  poster: ['Artwork', 'PosterTools'],
  trip: ['CompassPad', 'Ranking'],
  day: ['Timeline', 'Stops'],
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
    Instrument: {
      ...schema('Instrument', {
        layout: string,
        first: ref('Child'),
        second: ref('Child'),
        extra: ref('Child'),
        samples: ref('Child'),
      }),
      required: ['component', 'layout', 'first'],
    },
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

function layout(kind: Kind, data: Data, ready = true) {
  return [
    {
      id: 'root',
      component: 'Instrument',
      layout: kind,
      first: 'preview',
      ...(ready ? { second: 'controls' } : {}),
      ...(ready && data.fonts ? { samples: 'type' } : {}),
      ...(ready && data.motion ? { extra: 'player' } : {}),
    },
    ...(ready && data.fonts
      ? [
          {
            id: 'type',
            component: 'TypeSampler',
            face: { '@path': '/face' },
            title: { '@path': '/title' },
            action: { event: { name: 'toggleFonts' } },
          },
        ]
      : []),
    ...(ready && data.motion
      ? [
          {
            id: 'player',
            component: 'Playback',
            playing: { '@path': '/playing' },
            speed: { '@path': '/speed' },
          },
        ]
      : []),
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
  create(kind: Kind, data: Data) {
    const surfaceId = kind + '-' + (this.processor.getSurfaces().size + 1);
    const bindings = Object.fromEntries(Object.keys(data).map((k) => [k, { '@path': '/' + k }]));
    const preview = { id: 'preview', component: pairs[kind][0], ...bindings };
    this.apply({
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId,
        dataModel: { ...data },
        components: [...layout(kind, data, false), preview],
      },
    });
    const name =
      kind === 'poster'
        ? 'toggleFonts'
        : kind === 'trip'
          ? 'planWinner'
          : kind === 'day'
            ? 'printDay'
            : null;
    this.pending.set(surfaceId, () => {
      this.apply({
        version: '1.0',
        updateComponents: {
          surfaceId,
          components: [
            ...layout(kind, data),
            {
              id: 'controls',
              component: pairs[kind][1],
              ...bindings,
              ...(name ? { action: { event: { name } } } : {}),
            },
          ],
        },
      });
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.finish(surfaceId);
    return surfaceId;
  }
  replay(id: string, kind: Kind) {
    this.finish(id);
    const data = this.read(id);
    this.apply({
      version: '1.0',
      updateComponents: { surfaceId: id, components: layout(kind, data, false) },
    });
    this.pending.set(id, () =>
      this.apply({
        version: '1.0',
        updateComponents: { surfaceId: id, components: layout(kind, data) },
      }),
    );
  }
  read(id: string): Data {
    const signal = this.processor.getSurface(id)!.dataModel.getSignal<Data>('/');
    return { ...peekValue(signal) };
  }
  update(surfaceId: string, data: Data) {
    this.finish(surfaceId);
    const old = this.read(surfaceId);
    if (old.motion !== data.motion || old.fonts !== data.fonts)
      this.apply({
        version: '1.0',
        updateComponents: { surfaceId, components: layout('poster', data) },
      });
    for (const [key, value] of Object.entries(data))
      if (value !== old[key]) {
        this.apply({ version: '1.0', updateDataModel: { surfaceId, path: '/' + key, value } });
      }
  }
}
