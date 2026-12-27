import { useState, useEffect, type PointerEvent } from 'react';
import { Pause, Play, RotateCcw, Plus, ArrowUpRight, Minus, X } from 'lucide-react';
import { clamp, wheelWinner, minutes } from './model';

type Bound<K extends string> = Record<K, number> &
  Record<`set${Capitalize<K>}`, (v: number) => void>;
type Timer = Bound<'seconds' | 'end' | 'left'> & { label: string };
const remaining = (p: Timer) =>
  p.end ? Math.max(0, Math.ceil((p.end - Date.now()) / 1000)) : p.left;
function useTime(p: Timer) {
  const [, tick] = useState(0);
  const t = remaining(p);
  useEffect(() => {
    if (!p.end || !t) return;
    const id = setTimeout(
      () => tick((v) => v + 1),
      Math.max(10, p.end - (t - 1) * 1000 - Date.now() + 5),
    );
    return () => clearTimeout(id);
  }, [t, p.end]);
  return t;
}
const fmt = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
function reset(p: Timer, seconds = p.seconds) {
  p.setEnd(0);
  p.setLeft(seconds);
  p.setSeconds(seconds);
}
const ticks = Array.from({ length: 120 }, (_, i) => i);
export function TimeDial({ props: p }: { props: Timer }) {
  const left = useTime(p),
    frac = left / 3600;
  function select(e: PointerEvent<SVGSVGElement>) {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - left - width / 2,
      y = e.clientY - top - height / 2;
    if (Math.hypot(x, y) < width * 0.255) return;
    const minutes = ((Math.atan2(x, -y) * 30) / Math.PI + 60) % 60;
    reset(p, clamp(Math.round(minutes) || 60, 1, 60) * 60);
  }
  return (
    <div className="dial">
      <svg
        viewBox="0 0 300 300"
        role="slider"
        tabIndex={0}
        aria-label="Timer duration"
        aria-valuemin={1}
        aria-valuemax={60}
        aria-valuenow={p.seconds / 60}
        onKeyDown={(e) => {
          if (/^Arrow/.test(e.key)) {
            e.preventDefault();
            reset(p, clamp(p.seconds + (/Right|Up/.test(e.key) ? 60 : -60), 60, 3600));
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          select(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) select(e);
        }}
      >
        {ticks.map((i) => (
          <path
            key={i}
            transform={'rotate(' + 3 * i + ' 150 150)'}
            d={i % 10 ? 'M150 10V23' : 'M150 7V29'}
            strokeWidth={i % 10 ? 2.5 : 4}
            strokeLinecap="round"
            stroke={i / 120 < frac ? '#ff6935' : '#464544'}
          />
        ))}
        <circle cx="150" cy="150" fill="none" stroke="#31302e" strokeWidth="9" r="108" />
        <circle
          cx="150"
          cy="150"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          r="108"
          pathLength="1"
          strokeDasharray={left / p.seconds + ' 1'}
          transform="rotate(-90 150 150)"
        />
        <circle
          cx="150"
          cy="16"
          r="7"
          fill="white"
          transform={'rotate(' + frac * 360 + ' 150 150)'}
        />
      </svg>
      <div>
        <small>
          {left === 0 ? 'FINISHED' : p.end ? 'RUNNING' : left === p.seconds ? 'READY' : 'PAUSED'}
        </small>
        <strong>{fmt(left)}</strong>
        <span>{p.label}</span>
      </div>
    </div>
  );
}
export function TimerControls({ props: p }: { props: Timer }) {
  const left = useTime(p);
  const running = !!(p.end && left);
  return (
    <div className="side timing">
      <div className="title">Set duration</div>
      <div className="preset">
        {[5, 10, 15, 25, 30, 45].map((v) => (
          <button key={v} aria-pressed={v * 60 === p.seconds} onClick={() => reset(p, v * 60)}>
            {v} min
          </button>
        ))}
      </div>
      <div className="pair between">
        <button
          aria-label="One minute less"
          disabled={p.seconds <= 60}
          onClick={() => reset(p, p.seconds - 60)}
        >
          <Minus />
        </button>
        {p.seconds / 60} {p.seconds === 60 ? 'minute' : 'minutes'}
        <button
          aria-label="One minute more"
          disabled={p.seconds >= 3600}
          onClick={() => reset(p, p.seconds + 60)}
        >
          <Plus />
        </button>
      </div>
      <div className="actions">
        <button className="shuffle" aria-label="Reset timer" onClick={() => reset(p)}>
          <RotateCcw size={17} />
        </button>
        <button
          className="primary"
          onClick={() => {
            if (running) {
              p.setLeft(remaining(p));
              p.setEnd(0);
            } else p.setEnd(Date.now() + (left || p.seconds) * 1000);
          }}
        >
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running ? 'Pause' : !left ? 'Restart' : left === p.seconds ? 'Start' : 'Resume'}
        </button>
      </div>
    </div>
  );
}
const swatches = [
  '#d2b2ff',
  '#ff7641',
  '#ffe653',
  '#66e1ba',
  '#ff95c1',
  '#8faaff',
  '#f5efde',
  '#bade45',
];
type Choices = Bound<'angle' | 'spinUntil'> & { minuteMode: number; choices: string; setChoices: (v: string) => void };
function useSpin(p: Choices) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!p.spinUntil) return;
    const id = setTimeout(() => setDone(p.spinUntil), Math.max(0, p.spinUntil - Date.now()));
    return () => clearTimeout(id);
  }, [p.spinUntil]);
  return p.spinUntil > done && p.spinUntil > Date.now();
}
export function Wheel({ props: p }: { props: Choices }) {
  const items = p.choices.split('|'),
    step = 360 / items.length;
  return (
    <div className="wheel-graphic">
      <svg viewBox="0 0 300 300" aria-label="Choice wheel">
        <g
          className="disc"
          style={{
            transform: 'rotate(' + p.angle + 'deg)',
            transitionDuration: p.spinUntil ? '1.9s' : '0s',
          }}
        >
          {items.map((name, i) => {
            const a = (step * Math.PI) / 360,
              dx = 139 * Math.sin(a),
              dy = 139 * Math.cos(a);
            return (
              <g key={i} transform={'rotate(' + i * step + ' 150 150)'}>
                <path
                  d={`M150 150L${150 - dx} ${150 - dy}A139 139 0 0 1 ${150 + dx} ${150 - dy}Z`}
                  stroke="#111"
                  strokeWidth="2"
                  fill={swatches[i]}
                />
                <text
                  x="150"
                  y="68"
                  textAnchor="middle"
                  transform="rotate(-90 150 62)"
                  fontSize={Math.min(18, 155 / name.length)}
                  fontWeight="800"
                >
                  {name}
                </text>
              </g>
            );
          })}
          <circle r="22" cx="150" cy="150" fill="#121212" />
          <circle r="7" cx="150" cy="150" fill="#fff" />
        </g>
        <path
          d="M134 5H166L150 35Z"
          strokeLinejoin="round"
          stroke="black"
          strokeWidth="3"
          fill="white"
        />
      </svg>
    </div>
  );
}
export function WheelControls({ props: p }: { props: Choices }) {
  const [text, setText] = useState('');
  const spinning = useSpin(p);
  const valid = !!text.trim() && (!p.minuteMode || !!minutes(text.trim()));
  const items = p.choices.split('|');
  const winner = wheelWinner(p.choices, p.angle);
  function change(next: string[]) {
    p.setSpinUntil(0);
    p.setAngle(0);
    p.setChoices(next.join('|'));
  }
  return (
    <div className="side picking">
      <div className="title" aria-live="polite">
        {spinning ? 'Spinning…' : p.angle ? winner : 'Pick one'}
      </div>
      <div className="choices">
        {items.map((item, i) => (
          <button
            key={i}
            title={'Remove ' + item}
            disabled={items.length <= 2 || spinning}
            onClick={() => change(items.filter((_, j) => j !== i))}
          >
            <i style={{ background: swatches[i] }} />
            {item}
            {items.length > 2 && <X size={12} />}
          </button>
        ))}
      </div>
      {items.length < 8 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!spinning && valid) {
              change([...items, text.trim()]);
              setText('');
            }
          }}
        >
          <input
            aria-label="Add choice"
            maxLength={20}
            placeholder={p.minuteMode ? 'Add 1–60 minutes' : 'Add an option'}
            inputMode={p.minuteMode ? 'numeric' : 'text'}
            value={text}
            onChange={(e) => setText(e.target.value.replaceAll('|', ''))}
          />
          <button aria-label="Add option" disabled={spinning || !valid}>
            <ArrowUpRight size={18} />
          </button>
        </form>
      )}
      <button
        className="primary"
        disabled={spinning}
        onClick={() => {
          const index = Math.floor(Math.random() * items.length);
          p.setSpinUntil(
            Date.now() + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1900),
          );
          p.setAngle((Math.ceil(p.angle / 360) + 5) * 360 - (index * 360) / items.length);
        }}
      >
        {spinning ? 'Spinning…' : p.angle ? 'Spin again' : 'Spin the wheel'}
      </button>
    </div>
  );
}
