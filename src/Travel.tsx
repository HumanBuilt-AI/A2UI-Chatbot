import { useState, type PointerEvent } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  Compass,
  Sun,
  Minus,
  Plus,
  Coffee,
  Trees,
  Landmark,
  Utensils,
  MapPin,
} from 'lucide-react';
import { cities, ranked, names, clamp, durations, keys, stretch, type Data } from './model';

type Bound<K extends string> = Record<K, number> &
  Record<`set${Capitalize<K>}`, (v: number) => void>;
type Weights = Bound<'w0' | 'w1' | 'w2'>;
type Day = Bound<'city' | 'start' | 'a' | 'b' | 'c' | 'd'> & { place: string; stops: string };
const labels = (p: Day) => (p.stops ? p.stops.split('|') : cities[p.city].spots);
const points = [
  [150, 46],
  [40, 218],
  [260, 218],
];
export function CompassPad({ props: p }: { props: Weights }) {
  const w = [p.w0, p.w1, p.w2];
  function set(weights: number[]) {
    const [a, b] = weights.map((n) => Math.round((n / weights.reduce((v, u) => v + u)) * 100));
    p.setW0(a);
    p.setW1(Math.min(100 - a, b));
    p.setW2(Math.max(0, 100 - a - b));
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    const a = clamp((218 - point.y) / 172, 0, 1);
    const b = clamp((1 - a) / 2 + (150 - point.x) / 220, 0, 1 - a);
    set([a, b, 1 - a - b]);
  }
  const x = 150 + (p.w2 - p.w1) * 1.1,
    y = 218 - p.w0 * 1.72;
  return (
    <div className="pad">
      <svg
        viewBox="0 0 300 262"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
        }}
        aria-label="Priority triangle"
      >
        {Array.from({ length: 11 }, (_, i) => (
          <path
            key={i}
            d="M150 46 40 218H260Z"
            fill="none"
            stroke={i ? '#393939' : '#949494'}
            transform={`translate(150 161) scale(${1 - i / 11}) translate(-150 -161)`}
          />
        ))}
        {points.map(([xx, yy], i) => (
          <g key={i}>
            <path d={`M${x} ${y} L${xx} ${yy}`} stroke="currentColor" strokeDasharray="3 4" />
            <circle cx={xx} cy={yy} r="4" fill="currentColor" />
            <text x={xx} y={i ? 245 : 23} textAnchor="middle" fill="white">
              {names[i]}
            </text>
          </g>
        ))}
        <circle cx={x} cy={y} r="23" fill="currentColor" opacity=".19" />
        <circle cx={x} cy={y} r="12" fill="currentColor" stroke="black" strokeWidth="3" />
      </svg>
      <div className="weights">
        {names.map((n, i) => (
          <button
            key={n}
            aria-label={'Prioritize ' + n}
            onClick={() => set(w.map((_, j) => (i === j ? 80 : 10)))}
          >
            {n} <b>{w[i]}%</b>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Ranking({ props: p }: { props: Weights & { action: () => void } }) {
  const order = ranked({ w0: p.w0, w1: p.w1, w2: p.w2 });
  return (
    <div className="rank">
      <div className="title">
        <Compass size={20} />
        Weekend picks
      </div>
      <div className="rankings" aria-live="polite">
        {cities.map((c, index) => {
          const i = order.findIndex((v) => v.i === index);
          return (
            <div
              key={index}
              className={'city ' + (i === 0 ? 'lead' : '')}
              style={{ transform: 'translateY(' + i * 100 + '%)' }}
            >
              <div>
                <small>0{i + 1}</small>
                {c.city}
                <b>{order[i].score}</b>
              </div>
              <div
                className="ticks"
                style={{
                  background:
                    'linear-gradient(to right,currentColor ' + order[i].score + '%, #373737 0)',
                }}
              />
            </div>
          );
        })}
      </div>
      <p>Illustrative scores out of 100</p>
      <button className="primary" onClick={() => p.action()}>
        Plan a day in {order[0].city} <ArrowUpRight size={17} />
      </button>
    </div>
  );
}
const time = (n: number) =>
  (Math.floor(n / 60) % 12 || 12) +
  ':' +
  String(n % 60).padStart(2, '0') +
  (n >= 720 ? ' PM' : ' AM');
const duration = (n: number) =>
  [n >= 60 ? Math.floor(n / 60) + 'h' : '', n % 60 ? (n % 60) + 'm' : ''].filter(Boolean).join(' ');
const colors = ['#ffcc3e', '#7ae7bc', '#ac99ff', '#ff7a50'];
export function Timeline({ props: p }: { props: Day }) {
  const times = durations({ a: p.a, b: p.b, c: p.c, d: p.d });
  const [anchor, setAnchor] = useState<{ x: number; initial: number[]; width: number }>();
  const update = (i: number, n: number) => [p.setA, p.setB, p.setC, p.setD][i](n);
  const adjust = (i: number, delta: number, base = times) => {
    const value = clamp(delta, 30 - base[i], base[i + 1] - 30);
    update(i, base[i] + value);
    update(i + 1, base[i + 1] - value);
  };
  return (
    <div className="schedule">
      <div className="between">
        <div className="title">
          <Sun size={21} />A day in {p.place || cities[p.city].city}
        </div>
        <small>8 HOURS</small>
      </div>
      <div className="between clock">
        <div>
          {time(p.start)} <ArrowRight />
          {time(p.start + 480)}
        </div>
        <div className="pair">
          <button
            aria-label="Start earlier"
            disabled={p.start <= 360}
            onClick={() => p.setStart(Math.max(360, p.start - 30))}
          >
            <Minus />
          </button>
          <button
            aria-label="Start later"
            disabled={p.start >= 900}
            onClick={() => p.setStart(Math.min(900, p.start + 30))}
          >
            <Plus />
          </button>
        </div>
      </div>
      <div className="rail">
        {times.map((n, i) => (
          <div className="segment" key={i} style={{ width: n / 4.8 + '%', background: colors[i] }}>
            {i < 3 && (
              <button
                role="slider"
                aria-label={'Adjust ' + labels(p)[i]}
                aria-valuemin={30}
                aria-valuemax={n + times[i + 1] - 30}
                aria-valuenow={n}
                aria-valuetext={duration(n)}
                onKeyDown={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                    e.preventDefault();
                    adjust(i, /Right|Up/.test(e.key) ? 15 : -15);
                  }
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setAnchor({
                    initial: times,
                    x: e.clientX,
                    width: e.currentTarget.closest('.rail')!.clientWidth,
                  });
                }}
                onPointerMove={(e) => {
                  if (anchor && e.currentTarget.hasPointerCapture(e.pointerId))
                    adjust(
                      i,
                      Math.round(((e.clientX - anchor.x) / anchor.width) * 32) * 15,
                      anchor.initial,
                    );
                }}
                onLostPointerCapture={() => setAnchor(undefined)}
              >
                <span />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
export function Stops({ props: p }: { props: Day & { action: () => void } }) {
  const times = durations({ a: p.a, b: p.b, c: p.c, d: p.d });
  function resize(i: number, n: number) {
    const d: Data = Object.fromEntries(keys.map((k, j) => [k, times[j]]));
    const values = durations(stretch(d, i, n));
    [p.setA, p.setB, p.setC, p.setD].forEach((set, j) => set(values[j]));
  }
  return (
    <div className="stops">
      {[Coffee, Trees, Landmark, Utensils].map((Icon, i) => {
        const label = labels(p)[i];
        return (
          <div className="stop" key={i}>
            <Icon size={18} color={colors[i]} />
            <span>{time(p.start + times.slice(0, i).reduce((a, b) => a + b, 0))}</span>
            <strong>{label}</strong>
            <div className="pair">
              <button
                disabled={times[i] <= 30}
                aria-label={'Shorten ' + label}
                onClick={() => resize(i, -15)}
              >
                <Minus />
              </button>
              <b>{duration(times[i])}</b>
              <button
                disabled={times[i] >= 390}
                aria-label={'Extend ' + label}
                onClick={() => resize(i, 15)}
              >
                <Plus />
              </button>
            </div>
          </div>
        );
      })}
      <div className="between endnote">
        <small>
          <MapPin size={14} />
          Sample itinerary
        </small>
        <button onClick={() => p.action()}>
          Make a trip poster <ArrowUpRight size={15} />
        </button>
      </div>
    </div>
  );
}
