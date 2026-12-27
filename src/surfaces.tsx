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
import { defaults, type Data, type Kind } from './model';

function Instrument({
  props,
  buildChild,
}: {
  props: { layout: Kind; first: string; second: string; extra?: string };
  buildChild: (id: string) => ReactNode;
}) {
  const phase = useRef(0);
  return (
    <Phase.Provider value={phase}>
      <section className={'instrument ' + props.layout}>
        {buildChild(props.first)}
        {buildChild(props.second)}
        {props.extra && buildChild(props.extra)}
      </section>
    </Phase.Provider>
  );
}
const views = { Instrument, Playback, Artwork, PosterTools, CompassPad, Ranking, Timeline, Stops };
const pairs: Record<Kind, [string, string]> = {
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
      }),
      required: ['component', 'layout', 'first', 'second'],
    },
    Playback: schema('Playback', { playing: ref('DynamicNumber'), speed: ref('DynamicNumber') }),
    ...Object.fromEntries(
      Object.entries(pairs).flatMap(([kind, pair]) =>
        pair.map((name, i) => [
          name,
          schema(name, {
            ...fields(kind as Kind),
            ...(i === 1 && kind !== 'poster' ? { action: ref('Action') } : {}),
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

function layout(kind: Kind, motion: boolean) {
  return [
    {
      id: 'root',
      component: 'Instrument',
      layout: kind,
      first: 'preview',
      second: 'controls',
      ...(motion ? { extra: 'player' } : {}),
    },
    ...(motion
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
  create(kind: Kind, data: Data) {
    const surfaceId = kind + '-' + (this.processor.getSurfaces().size + 1);
    const bindings = Object.fromEntries(Object.keys(data).map((k) => [k, { '@path': '/' + k }]));
    this.apply({
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId,
        dataModel: { ...data },
        components: [
          ...layout(kind, !!data.motion),
          { id: 'preview', component: pairs[kind][0], ...bindings },
          {
            id: 'controls',
            component: pairs[kind][1],
            ...bindings,
            ...(kind === 'poster'
              ? {}
              : { action: { event: { name: kind === 'trip' ? 'planWinner' : 'printDay' } } }),
          },
        ],
      },
    });
    return surfaceId;
  }
  read(id: string): Data {
    const signal = this.processor.getSurface(id)!.dataModel.getSignal<Data>('/');
    return { ...peekValue(signal) };
  }
  update(surfaceId: string, data: Data) {
    const old = this.read(surfaceId);
    if (old.motion !== data.motion)
      this.apply({
        version: '1.0',
        updateComponents: { surfaceId, components: layout('poster', !!data.motion) },
      });
    for (const [key, value] of Object.entries(data))
      if (value !== old[key]) {
        this.apply({ version: '1.0', updateDataModel: { surfaceId, path: '/' + key, value } });
      }
  }
}
