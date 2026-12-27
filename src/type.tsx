import { Check, CaseSensitive, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/unbounded';
import '@fontsource/monoton/latin.css';

export const faces = [
  { name: 'Anton', family: 'Anton', weight: 400 },
  { name: 'Fraunces', family: 'Fraunces Variable', weight: 800 },
  { name: 'Unbounded', family: 'Unbounded Variable', weight: 850 },
  { name: 'Monoton', family: 'Monoton', weight: 400 },
];
export function displayFont(i: number) {
  const { family, weight } = faces[i];
  return weight + ' 104px "' + family + '"';
}
const themes = ['Inter', 'Bricolage Grotesque', 'Space Grotesk', 'Fraunces', 'DM Sans'];
export function Typeface() {
  const [open, toggle] = useState(false);
  const [active, choose] = useState(() => {
    try {
      return themes.find((n) => n === localStorage.getItem('sayplay-dashboard-font')) ?? themes[0];
    } catch {
      return themes[0];
    }
  });
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const body = active === 'Fraunces' ? 'DM Sans' : active;
    root.style.setProperty('--body', '"' + body + ' Variable"');
    root.style.setProperty('--display', '"' + active + ' Variable"');
    try {
      localStorage.setItem('sayplay-dashboard-font', active);
    } catch {}
  }, [active]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!target.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return (
    <div
      className="font-picker"
      ref={target}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          toggle(false);
          target.current?.querySelector('button')?.focus();
        }
      }}
    >
      <button aria-label="Interface fonts" aria-expanded={open} onClick={() => toggle(!open)}>
        <CaseSensitive size={22} />
        <span>Interface fonts</span>
      </button>
      {open && (
        <div className="font-options">
          <small>Interface type</small>
          {themes.map((name) => (
            <button
              key={name}
              style={{ fontFamily: '"' + name + ' Variable"' }}
              aria-pressed={active === name}
              onClick={() => choose(name)}
            >
              {name}
              {active === name && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
type SpecimenProps = {
  face: number;
  title: string;
  setTitle: (v: string) => void;
  setFace: (v: number) => void;
  action: () => void;
};
export function TypeSampler({ props: p }: { props: SpecimenProps }) {
  return (
    <div className="sampler">
      <div className="sample-head">
        <input
          aria-label="Poster title"
          maxLength={26}
          value={p.title}
          placeholder="Type your headline"
          onChange={(e) => p.setTitle(e.target.value)}
          onBlur={() => {
            if (!p.title.trim()) p.setTitle('After Hours');
          }}
        />
        <button aria-label="Close poster fonts" onClick={() => p.action()}>
          <X size={18} />
        </button>
      </div>
      <div className="specimens">
        {faces.map(({ family, name, weight }, i) => (
          <button
            aria-label={name}
            key={name}
            aria-pressed={p.face === i}
            onClick={() => p.setFace(i)}
          >
            <span
              style={{
                fontFamily: '"' + family + '"',
                fontWeight: weight,
                fontSize:
                  'clamp(13px, ' +
                  Math.min(6, (i < 2 ? 49 : 41) / Math.max(1, p.title.length)) +
                  'cqw, 28px)',
              }}
            >
              {p.title || 'Aa'}
            </span>
            <small>
              {name}
              {p.face === i && <Check size={13} />}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
