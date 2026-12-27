import { createContext, useContext, useRef, useEffect, useState, type PointerEvent } from 'react';
import {
  CaseSensitive,
  Play,
  Pause,
  Download,
  Shuffle,
  Check,
  Orbit,
  Waves,
  Flower,
  SlidersHorizontal,
} from 'lucide-react';
import { clamp, palettes, shapes, remix, type Data } from './model';

import { displayFont } from './type';
export const Phase = createContext({ current: 0 });
type Art = {
  face: number;
  fonts: number;
  motion: number;
  playing: number;
  speed: number;
  title: string;
  subtitle: string;
  line: string;
  from: string;
  until: string;
  palette: number;
  shape: number;
  twist: number;
  density: number;
};
type Setters = { [K in keyof Art as `set${Capitalize<K>}`]: (v: Art[K]) => void };
type Controls = Art & Setters;

// Draw at poster coordinates. Both the preview and the export use this path.
function paint(c: HTMLCanvasElement, p: Art, phase = 0, progress = 1) {
  const g = c.getContext('2d')!,
    colors = palettes[p.palette].slice(1);
  const { sin, cos, PI } = Math,
    tau = 2 * PI,
    spin = p.twist / 100,
    count = Math.round(27 + p.density * 1.18);
  g.setTransform(c.width / 400, 0, 0, c.height / 500, 0, 0);
  g.fillStyle = '#070708';
  g.fillRect(0, 0, 400, 500);
  const ink = '#fff8ea';
  function type(t: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left') {
    g.font = size + 'px "Space Mono"';
    g.textAlign = align;
    g.fillStyle = ink;
    g.fillText(t, x, y);
  }
  type(p.line === 'DAY TRIP' ? 'TRAVEL SERIES' : 'SOUND SERIES', 19, 24, 11);
  type('Nº  01', 381, 24, 11, 'right');
  g.font = displayFont(p.face);
  g.textAlign = 'left';
  const title = (p.title.trim() || 'Aa').toUpperCase();
  const m = g.measureText(title);
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const scale = Math.min(
    88 / Math.max(1, height),
    1.35,
    ((p.face === 0 ? 2.2 : 1.55) * 364) / Math.max(1, m.width),
  );
  g.save();
  g.translate(18, 79 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * scale) / 2);
  g.scale(364 / Math.max(1, m.width), scale);
  g.fillText(title, 0, 0);
  g.restore();
  g.save();
  g.beginPath();
  g.rect(0, 127, 400, 314);
  g.clip();
  g.translate(200, 283);
  const grad = g.createLinearGradient(-130, -115, 110, 135);
  [colors[3], colors[0], colors[1], colors[2]].forEach((color, i) =>
    grad.addColorStop([0, 0.29, 0.63, 1][i], color),
  );
  g.strokeStyle = grad;
  g.lineWidth = 1.6;
  for (let i = 0; i < Math.ceil(count * progress); i++) {
    const f = i / (count - 1),
      angle = f * tau;
    g.beginPath();
    if (p.shape === 0) {
      const a = angle + spin * 0.65;
      const rad = 100 + sin(3 * a + spin * 5 + phase) * 18;
      const x = rad * cos(a) * 1.2,
        y = rad * sin(a) * 0.79;
      const r = 56 + cos(3 * a + spin * 5 + phase) * 19;
      g.ellipse(x, y, r * 1.36, r * 0.65, a + spin * 3 + sin(3 * a + phase) * 0.6, 0, tau);
    } else if (p.shape === 1) {
      for (let j = -205; j < 208; j += 2) {
        const y =
          sin(j / 69 + f * 3 + phase) * 73 +
          sin(j / 33 - f * spin * 7 - phase) * 29 +
          (f - 0.5) * 96;
        g.lineTo(j, y);
      }
    } else {
      const r = 26 + f * 101;
      for (let j = 0; j <= 360; j++) {
        const a = (j * tau) / 360;
        const radius = r * (1 + 0.21 * cos(6 * a + f * spin * 10 + phase));
        g.lineTo(radius * cos(a) * 1.21, radius * sin(a));
      }
      g.closePath();
    }
    g.stroke();
  }
  g.restore();
  function star(x: number, y: number, r: number) {
    g.save();
    g.translate(x, y);
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(0, -r);
    for (let i = 0; i < 4; i++) {
      g.quadraticCurveTo(0, 0, r, 0);
      g.rotate(PI / 2);
    }
    g.fill();
    g.restore();
  }
  star(200, 20, 8);
  star(43, 170, 15);
  star(356, 413, 19);
  g.fillStyle = ink;
  g.fillRect(19, 448, 362, 1);
  type(p.subtitle, 19, 470, 13);
  type(p.line, 19, 487, 13);
  type(p.from, 199, 470, 13, 'center');
  type('→ ' + p.until, 199, 487, 13, 'center');
  for (let i = 0; i < 82; i++) {
    if (sin(i * i + 2) > 0.04) g.fillRect(283 + i * 1.2, 461, 1.32, 26);
  }
}
export function Artwork({ props: p }: { props: Controls }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const phase = useContext(Phase);
  const start = useRef(performance.now());
  const lastArt = useRef('');
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const art = [p.shape, p.palette, p.face, p.title].join('/');
    if (lastArt.current && lastArt.current !== art && !reduced && ref.current) {
      ref.current.animate([{ opacity: 0.72 }, { opacity: 1 }], {
        duration: 240,
        easing: 'ease-out',
      });
    }
    lastArt.current = art;
    let active = true;
    if (!p.motion) phase.current = 0;
    const render = () => {
      if (active && ref.current) {
        const fraction = reduced ? 1 : Math.min(1, (performance.now() - start.current) / 820);
        paint(ref.current, p, phase.current, 1 - (1 - fraction) ** 2);
      }
    };
    render();
    let frame = 0,
      last = performance.now();
    function tick(now: number) {
      if (p.motion && p.playing) {
        phase.current =
          (phase.current + Math.min(now - last, 80) * 0.0012 * p.speed) % (2 * Math.PI);
        last = now;
      }
      render();
      if ((p.motion && p.playing) || (!reduced && now - start.current < 820))
        frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (
        active &&
        entry.isIntersecting &&
        ((p.motion && p.playing) || (!reduced && performance.now() - start.current < 820))
      )
        frame = requestAnimationFrame(tick);
    });
    observer.observe(ref.current!);
    Promise.all([
      document.fonts.load(displayFont(p.face)),
      document.fonts.load('13px "Space Mono"'),
    ]).then(render);
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [p]);
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    p.setTwist(clamp(Math.round(((e.clientX - b.left) * 100) / b.width), 0, 100));
    p.setDensity(clamp(Math.round(((b.bottom - e.clientY) * 100) / b.height), 0, 100));
  };
  return (
    <canvas
      ref={ref}
      width="800"
      height="1000"
      className="print"
      aria-label={p.title + ' poster. Adjust twist and density using the sliders.'}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
      }}
    />
  );
}

export function PosterTools({ props: p }: { props: Controls & { action: () => void } }) {
  const [saved, setSaved] = useState(false);
  const phase = useContext(Phase);
  async function save() {
    await document.fonts.load(displayFont(p.face));
    await document.fonts.ready;
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 2000;
    paint(c, p, phase.current);
    const a = document.createElement('a');
    a.href = c.toDataURL();
    a.download = p.title + '.png';
    a.click();
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }
  function shuffle() {
    const v = remix({ palette: p.palette, shape: p.shape } as Data);
    p.setPalette(+v.palette);
    p.setShape(+v.shape);
    p.setTwist(+v.twist);
    p.setDensity(+v.density);
  }
  return (
    <div className="tools">
      <div className="title">
        <SlidersHorizontal size={18} />
        Poster mixer
        <button
          className="poster-type"
          aria-label="Poster fonts"
          title="Poster fonts"
          aria-expanded={!!p.fonts}
          onClick={() => p.action()}
        >
          <CaseSensitive size={21} />
        </button>
      </div>
      <div className="seg">
        {[Orbit, Waves, Flower].map((Icon, i) => (
          <button key={i} aria-pressed={p.shape === i} onClick={() => p.setShape(i)}>
            <Icon size={16} />
            {shapes[i]}
          </button>
        ))}
      </div>
      <div className="colors">
        {palettes.map(([name, a, b, c], i) => (
          <button
            title={name}
            aria-label={name + ' palette'}
            aria-pressed={i === p.palette}
            key={name}
            onClick={() => p.setPalette(i)}
          >
            <span style={{ background: 'linear-gradient(120deg,' + [a, b, c].join(',') + ')' }} />
          </button>
        ))}
      </div>
      {(['twist', 'density'] as const).map((key, i) => (
        <label key={key} className="slider">
          <span>
            {key}
            <output>
              {p[key]}
              {i ? '%' : '°'}
            </output>
          </span>
          <input
            type="range"
            aria-label={key}
            value={p[key]}
            onChange={(e) => (i ? p.setDensity : p.setTwist)(+e.target.value)}
            style={{
              background:
                'linear-gradient(to right, var(--accent) ' +
                p[key] +
                '%, #414141 0) center / 100% 5px no-repeat',
            }}
          />
        </label>
      ))}
      <div className="actions">
        <button
          onClick={shuffle}
          className="shuffle"
          aria-label="Shuffle poster"
          title="Shuffle poster"
        >
          <Shuffle size={19} />
        </button>
        <button className="primary" onClick={save}>
          {saved ? <Check size={17} /> : <Download size={17} />}
          {saved ? 'Saved' : p.motion ? 'Save frame' : 'Save poster'}
        </button>
      </div>
    </div>
  );
}

export function Playback({
  props: p,
}: {
  props: Pick<Controls, 'speed' | 'playing' | 'setPlaying' | 'setSpeed'>;
}) {
  return (
    <div className="playback">
      <button className="transport" onClick={() => p.setPlaying(1 - p.playing)}>
        {p.playing ? <Pause size={16} /> : <Play size={16} />}
        {p.playing ? 'Pause' : 'Play'}
      </button>
      <div className="oscillator" aria-hidden>
        {Array.from({ length: 42 }, (_, i) => (
          <i
            key={i}
            style={{
              height: 5 + Math.abs(Math.sin(i * 0.32)) * 18,
              animationDelay: -(i * 0.11) / p.speed + 's',
              animationDuration: 1 / p.speed + 's',
              animationPlayState: p.playing ? 'running' : 'paused',
            }}
          />
        ))}
      </div>
      {[0.5, 1, 2].map((speed) => (
        <button key={speed} aria-pressed={p.speed === speed} onClick={() => p.setSpeed(speed)}>
          {speed}×
        </button>
      ))}
    </div>
  );
}
