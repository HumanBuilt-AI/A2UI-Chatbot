import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'

const icons = {
  plus: 'M12 5v14M5 12h14', arrow: 'M7 17 17 7M7 7h10v10', send: 'M12 19V5m-6 6 6-6 6 6',
  poster: 'M3 3h18v18H3zM3 16l5-5 5 5 3-3 5 5M15 8h.01', planner: 'M5 4h14v16H5zM5 9h14M9 2v4m6-4v4M9 13h6m-6 4h4',
  triangle: 'M12 3 2.5 20h19L12 3Zm0 8v.01', timer: 'M9 2h6m-3 5v5l3 2m4-8 2 2M21 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  wheel: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3v18M4.2 7.5l15.6 9m0-9-15.6 9', combo: 'M9 7H6a4 4 0 0 0 0 8h3m6-8h3a4 4 0 0 1 0 8h-3m-7-4h8',
  shuffle: 'M3 6h3c4 0 6 12 10 12h5m-4-4 4 4-4 4M3 18h3c1.5 0 2.5-2 3.5-4m5-6c.5-1 1-2 2.5-2h4m-4-4 4 4-4 4',
  undo: 'M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10', redo: 'm15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10', help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-12-3a3 3 0 1 1 5 2c-1.2.8-2 1.2-2 2m0 3h.01',
  save: 'M6 3h12v18l-6-4-6 4V3Z', download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4', play: 'm8 4 12 8-12 8V4Z', pause: 'M9 5v14m6-14v14',
  orbit: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-3 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  wave: 'M2 12c3-8 7-8 10 0s7 8 10 0', bloom: 'M12 3c4 0 2 5 4 6s6 0 6 3-4 2-6 3-1 6-4 6-2-5-4-6-6 0-6-3 4-2 6-3 0-6 4-6Z',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6', cursor: 'M4 4l6 16 2.5-7.5L20 10 4 4Z', close: 'm6 6 12 12M18 6 6 18',
  reset: 'M4 11a8 8 0 1 1 2 6m-2-12v6h6', minus: 'M5 12h14', check: 'm5 12 4 4L19 6', menu: 'M4 6h16M4 12h16M4 18h16', clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2',
} as const
type IconName = keyof typeof icons
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>
}

const examples = [
  { kind: 'poster', title: 'Poster Mixer', desc: 'Shape a graphic', accent: '#ff7954', prompt: 'Make me a poster for a late-night DJ set.' },
  { kind: 'planner', title: 'Day Planner', desc: 'Make time for it', accent: '#7b9cff', prompt: 'Plan a perfect day in Chicago.' },
  { kind: 'triangle', title: 'Weekend Getaway', desc: 'Weigh your options', accent: '#c4ee76', prompt: 'Help me pick a weekend getaway.' },
  { kind: 'timer', title: 'Focus Timer', desc: 'Get in the zone', accent: '#c6aaff', prompt: 'Give me 12 minutes to focus.' },
  { kind: 'wheel', title: 'Choice Wheel', desc: 'Leave it to chance', accent: '#ffa7cb', prompt: 'Choose between tacos, sushi, pizza or ramen.' },
  { kind: 'combo', title: 'Secret Identity', desc: 'Wheel + poster + timer', accent: '#ffa7cb', prompt: 'Spin for a secret identity. Put the winner on an animated movie poster and a three-minute improv timer.' },
  { kind: 'drawing', title: 'Drawing Challenge', desc: 'Wheel + timer', accent: '#c6aaff', prompt: 'Give me a five-minute drawing challenge. Spin a wheel of unusual subjects and put the winner on my countdown.' },
] as const
type Kind = typeof examples[number]['kind']
const palettes = [
  { name: 'Heatwave', colors: ['#ff742c', '#fb4391', '#9c63ff', '#5425a3'] },
  { name: 'Blue Shift', colors: ['#39d8ff', '#436dff', '#a38cff', '#353ca4'] },
  { name: 'Acid Lime', colors: ['#d5ff5d', '#7be640', '#27bf9f', '#246d60'] },
  { name: 'Soft Signal', colors: ['#ffc1da', '#ff7ab1', '#d08eff', '#693cc4'] },
  { name: 'Monochrome', colors: ['#ffffff', '#b4bdd0', '#8f91a5', '#555560'] },
]
const forms = ['Orbit', 'Wave', 'Bloom'] as const
const fonts = ['Inter Bold', 'Mono', 'Editorial'] as const
type Poster = { form: typeof forms[number]; palette: number; twist: number; density: number; headline: string; font: typeof fonts[number]; animate: boolean; speed: number; x: number; y: number }
const defaultPoster: Poster = { form: 'Orbit', palette: 0, twist: 58, density: 72, headline: 'After Hours', font: 'Inter Bold', animate: false, speed: 1, x: 0, y: 0 }
type Scene = { kind: Kind | 'empty'; prompt: string; poster: Poster; minutes: number; choices: string[]; winner: string; city: string; start: string; durations: number[]; point: [number, number, number] }
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const empty: Scene = { kind: 'empty', prompt: '', poster: defaultPoster, minutes: 12, choices: ['Tacos', 'Sushi', 'Pizza', 'Ramen'], winner: '', city: 'Chicago', start: '09:00', durations: [90, 120, 75, 105, 90], point: [.4, .35, .25] }
const initial: Scene = { ...empty, kind: 'poster', prompt: examples[0].prompt }
const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] px-3 text-sm font-medium transition-colors hover:bg-white/10 disabled:text-[#686862] disabled:hover:bg-transparent'
const bounded = `${btn} border border-line bg-[#222221]`
const micro = 'font-mono text-xs font-medium uppercase tracking-[.14em] text-muted'
const field = 'min-h-11 w-full min-w-0 rounded-[7px] border border-line bg-[#121211] px-3 text-sm text-[#f4f3ee]'
const panel = 'overflow-hidden rounded-[13px] border border-line bg-panel'
const titleCase = (s: string) => s.replace(/\b\w/g, c => c.toUpperCase())

function parsePrompt(prompt: string, current: Scene): Scene | null {
  const p = prompt.toLowerCase()
  const minute = p.match(/(\d+|three|five|ten|twelve|fifteen|twenty|twenty-five)[- ]*min/)
  const wordMinutes: Record<string, number> = { three: 3, five: 5, ten: 10, twelve: 12, fifteen: 15, twenty: 20, 'twenty-five': 25 }
  const mins = minute ? clamp(wordMinutes[minute[1]] || Number(minute[1]), 1, 120) : undefined
  const wheel = /\b(spin|wheel|choose|pick between)\b/.test(p)
  const timer = /\b(timer|countdown|focus|minutes|minute)\b/.test(p)
  const poster = /\b(poster|headline|typography)\b/.test(p)
  const prefix = (kind: Kind): Scene => ({ ...empty, kind, prompt })
  if (/secret identity|improv/.test(p) || (wheel && poster)) return { ...prefix('combo'), minutes: mins ?? 3, choices: ['The Neon Phantom', 'Agent Moonbeam', 'Captain Static', 'The Velvet Fox'], poster: { ...defaultPoster, headline: 'Secret Identity', animate: true } }
  if (/drawing challenge/.test(p) || (wheel && timer)) return { ...prefix('drawing'), minutes: mins ?? 5, choices: ['A shy volcano', 'A disco mushroom', 'A detective octopus', 'A haunted teapot'] }
  if (/getaway|destinations|weekend trip/.test(p)) return prefix('triangle')
  if (/plan|itinerary/.test(p) && !poster) {
    const city = prompt.match(/\b(?:in|for|of)\s+([a-z]+(?:[ -][a-z]+){0,3})[.!?]?$/i)?.[1]
    return { ...prefix('planner'), city: city ? titleCase(city) : current.kind === 'planner' ? current.city : 'Chicago' }
  }
  if (wheel) {
    const text = prompt.match(/(?:between|with|of|:)\s+(.+)/i)?.[1]?.replace(/[.?!]+$/, '')
    const options = text?.split(/,|\s+(?:or|and)\s+/i).map(s => s.trim()).filter(Boolean).slice(0, 10)
    return { ...prefix('wheel'), choices: options && options.length > 1 ? options.map(titleCase) : empty.choices }
  }
  const palette = /\b(blue|cool|cyan)\b/.test(p) ? 1 : /\b(acid|green|lime)\b/.test(p) ? 2 : /\b(pink|soft signal)\b/.test(p) ? 3 : /\b(mono|black and white|monochrome)\b/.test(p) ? 4 : /\b(orange|heatwave)\b/.test(p) ? 0 : undefined
  const form = forms.find(f => p.includes(f.toLowerCase()))
  const headline = prompt.match(/(?:call it|headline(?: to|:)?|titled)\s+["“]?(.+?)["”]?[.!?]?$/i)?.[1]
  if (poster || ((current.kind === 'poster' || current.kind === 'combo') && (palette !== undefined || form || headline || /animate|density|twist|slower|faster|denser|minimal/.test(p)))) {
    const follow = (current.kind === 'poster' || current.kind === 'combo') && !/^make me a poster/i.test(prompt)
    const scene = follow ? current : prefix('poster')
    const prev = scene.poster
    return { ...scene, prompt, poster: { ...prev, palette: palette ?? prev.palette, form: form ?? prev.form, headline: headline || prev.headline, animate: /\bstop\b/.test(p) ? false : /animat/.test(p) ? true : prev.animate, density: /denser|more density/.test(p) ? clamp(prev.density + 18, 0, 100) : /minimal|less density/.test(p) ? clamp(prev.density - 22, 0, 100) : prev.density, twist: /twist/.test(p) ? clamp(prev.twist + 18, 0, 100) : prev.twist, speed: /slower/.test(p) ? clamp(prev.speed - .25, .25, 3) : /faster/.test(p) ? clamp(prev.speed + .25, .25, 3) : prev.speed } }
  }
  if (timer || mins) return { ...(current.kind === 'combo' || current.kind === 'drawing' ? current : prefix('timer')), prompt, minutes: mins ?? 12 }
  return null
}

function SectionHeader({ icon, title, accent, count, children }: { icon: IconName; title: string; accent: string; count: string; children?: ReactNode }) {
  return <header className="flex min-h-[62px] flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2 sm:px-5">
    <div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-[7px]" style={{ color: accent, background: `${accent}20` }}><Icon name={icon} size={17} /></span><h2 className="text-[15px] font-semibold tracking-[-.02em]">{title}</h2><span className={`${micro} hidden sm:inline`}>// {count}</span></div>
    {children && <div className="flex items-center gap-1">{children}</div>}
  </header>
}

function Range({ label, value, max = 100, min = 0, step = 1, display, onChange }: { label: string; value: number; max?: number; min?: number; step?: number; display?: string; onChange: (value: number) => void }) {
  return <label className="block text-sm"><span className="flex justify-between"><span>{label}</span><span className="font-mono text-sm text-signal">{display ?? value}</span></span><input type="range" className="block h-8 w-full" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} /></label>
}

function linework(p: Poster) {
  const count = Math.round(22 + p.density * .62)
  const path: string[] = []
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1), twist = (p.twist - 58) / 47
    let d = ''
    for (let j = 0; j <= 212; j++) {
      const t = j / 212 * Math.PI * 2
      const theta = t + 2.12 * u + twist * (u - .35) + .18 * Math.sin(t * 2 + u * 4)
      const pulse = p.form === 'Bloom' ? .72 + .25 * Math.cos(5 * t) : p.form === 'Wave' ? .73 + .23 * Math.sin(t * 4 + 3 * u) : .78 + .22 * Math.sin(t * 3 + u * 1.4)
      const r = (40 + 196 * u) * pulse
      const x = 399 + 38 * (u - .5) + p.x * (1 - u * .4) + r * (1.22 * Math.cos(theta) + .34 * Math.sin(theta)) + 19 * Math.sin(2 * t + 4 * u)
      const y = 229 - 52 * (u - .5) + p.y * (1 - u * .4) + r * (.78 * Math.sin(theta) - .33 * Math.cos(theta)) + 13 * Math.cos(3 * t + 4 * u)
      d += `${j ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`
    }
    path.push(`${d}Z`)
  }
  return path
}

function PosterMixer({ poster, change, save, saved, linked }: { poster: Poster; change: (p: Partial<Poster>, merge?: string) => void; save: () => void; saved: boolean; linked?: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  const id = useId()
  const paths = useMemo(() => linework(poster), [poster.density, poster.twist, poster.form, poster.x, poster.y])
  const colors = palettes[poster.palette].colors
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const text = poster.headline.trim() || 'Untitled'
  const words = text.toUpperCase().split(/\s+/)
  const split = Math.ceil(words.length / 2)
  const lines = words.length > 1 ? [words.slice(0, split).join(' '), words.slice(split).join(' ')] : words
  const fontSize = Math.min(101, 600 / Math.max(...lines.map(l => l.length)) * 1.45)
  function download() {
    if (!svg.current) return
    const clone = svg.current.cloneNode(true) as SVGSVGElement
    clone.setAttribute('width', '1360'); clone.setAttribute('height', '860')
    clone.querySelectorAll('animateTransform').forEach(el => el.remove())
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }))
    const a = document.createElement('a'); a.href = url; a.download = `${text.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'poster'}.svg`; a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return <section className={panel}>
    <SectionHeader icon="poster" title="Poster Mixer" accent="#ff7954" count={linked ? 'Linked output' : 'Interactive canvas'}>
      <button type="button" className={`${btn} ${saved ? 'text-signal' : 'text-muted'}`} onClick={save} aria-label="Save current experiment" title="Save experiment"><Icon name={saved ? 'check' : 'save'} size={17} /></button>
      <button type="button" className={bounded} onClick={download}><Icon name="download" size={16} />Export <span className="sr-only">SVG poster</span></button>
    </SectionHeader>
    <div className="grid xl:grid-cols-[minmax(0,1fr)_292px]">
      <div className="flex min-w-0 flex-col justify-center bg-[#141413] p-3 sm:p-4 xl:p-5">
        <div className="mx-auto w-full max-w-[715px] overflow-hidden rounded-[7px] border border-[#363332] bg-[#090909]">
          <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 430" className="block w-full touch-none cursor-grab active:cursor-grabbing" role="img" aria-label={`${text}, a procedural poster. Drag or use the arrow keys to reshape the artwork.`} tabIndex={0}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: poster.x, oy: poster.y } }}
            onPointerMove={e => { if (!drag.current) return; const a = drag.current; const scale = 680 / e.currentTarget.clientWidth; change({ x: clamp(a.ox + (e.clientX - a.x) * scale, -150, 150), y: clamp(a.oy + (e.clientY - a.y) * scale, -110, 110) }, 'drag') }}
            onLostPointerCapture={() => { drag.current = null }} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
            onKeyDown={e => { const offsets: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }; const move = offsets[e.key]; if (move) { e.preventDefault(); change({ x: clamp(poster.x + move[0], -150, 150), y: clamp(poster.y + move[1], -110, 110) }, 'drag') } }}>
            <defs><linearGradient id={`${id}-ink`} x1="7%" y1="20%" x2="96%" y2="80%">{colors.map((c, i) => <stop key={c} offset={['0%', '32%', '65%', '100%'][i]} stopColor={c} />)}</linearGradient></defs>
            <rect width="680" height="430" fill="#090909" />
            <path d="M26 57H654M26 374H654" stroke="#4f413e" strokeWidth=".75" />
            <g fill="#eee8db" fontFamily="IBM Plex Mono, monospace" fontSize="11" letterSpacing="1.45">
              <text x="27" y="36">SAY / PLAY® PRESENTS</text><text x="653" y="36" textAnchor="end">VOL. 01 — SERIES A</text>
            </g>
            <g fill="none" stroke={`url(#${id}-ink)`} strokeWidth=".84">
              {poster.animate && !reducedMotion && <animateTransform attributeName="transform" type="rotate" values="-7 399 229;7 399 229;-7 399 229" dur={`${5 / poster.speed}s`} repeatCount="indefinite" />}
              {paths.map((d, i) => <path key={i} d={d} opacity={.53 + .42 * i / paths.length} />)}
            </g>
            <g fill="#f3eee3" fontFamily={poster.font === 'Mono' ? 'IBM Plex Mono, monospace' : poster.font === 'Editorial' ? 'Georgia, serif' : 'Inter, Arial, sans-serif'} fontWeight="900" fontSize={fontSize} letterSpacing={poster.font === 'Inter Bold' ? -fontSize * .082 : -fontSize * .055}>
              {lines.map((line, i) => <text key={i} x="23" y={81 + fontSize * .79 + i * fontSize * .84}>{line}{i === lines.length - 1 && words.length > 1 ? '.' : ''}</text>)}
            </g>
            <g fill="#eee8db" fontFamily="IBM Plex Mono, monospace" fontSize="11" letterSpacing="1.15">
              <text x="27" y="397">{linked ? 'A LIVE GENERATIVE EXPERIMENT' : 'LATE NIGHT FREQUENCIES'}</text><text x="27" y="414" fill="#ad9d95">{linked ? 'SIGNAL / IN PLAY' : '23:00 — UNTIL LATE'}</text>
              <text x="653" y="397" textAnchor="end">FIG. 0{forms.indexOf(poster.form) + 1} / {poster.form.toUpperCase()}</text>
              <text x="653" y="414" textAnchor="end" fill="#ad9d95">GENERATIVE STUDIES</text>
            </g>
          </svg>
        </div>
        <div className="mx-auto mt-3 flex w-full max-w-[715px] flex-wrap items-center justify-between gap-2 text-sm text-muted"><span className="flex items-center gap-2"><Icon name="cursor" size={14} /> Drag artwork to reshape</span><span className={`${micro} flex items-center gap-2`}><span className="size-1.5 rounded-full bg-signal" /> Live canvas</span></div>
      </div>
      <div className="grid content-start gap-3 border-t border-line p-4 sm:grid-cols-2 sm:gap-x-6 xl:grid-cols-1 xl:gap-3 xl:border-l xl:border-t-0 xl:px-4">
        <div className="flex items-center justify-between sm:col-span-2 xl:col-span-1"><span className={`${micro} flex items-center gap-2 text-[#e0ded8]`}><Icon name="sliders" size={15} /> Mixer controls</span><button type="button" aria-label="Shuffle poster" title="Shuffle poster" className={`${btn} -my-2 -mr-2 text-muted hover:text-signal`} onClick={() => change({ form: forms[(forms.indexOf(poster.form) + 1 + Math.floor(Math.random() * 2)) % 3], palette: (poster.palette + 1 + Math.floor(Math.random() * 4)) % 5, twist: 15 + Math.floor(Math.random() * 80), density: 25 + Math.floor(Math.random() * 70), x: 0, y: 0 })}><Icon name="shuffle" size={17} /></button></div>
        <div><p className="mb-1.5 text-sm">Form</p><div className="grid grid-cols-3 gap-1 rounded-[8px] border border-line bg-[#121211] p-1" aria-label="Poster form" role="group">{forms.map(f => <button key={f} type="button" aria-pressed={poster.form === f} className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[5px] text-sm transition-colors ${poster.form === f ? 'bg-[#38251e] text-[#ff9a7a]' : 'text-muted hover:bg-white/10'}`} onClick={() => change({ form: f })}><Icon name={f.toLowerCase() as IconName} size={15} />{f}</button>)}</div></div>
        <div><div className="flex justify-between gap-1 text-sm"><p>Palette</p><span className="text-muted">{palettes[poster.palette].name}</span></div><div className="mt-0.5 flex justify-between gap-1" role="group" aria-label="Color palette">{palettes.map((p, i) => <button type="button" aria-label={p.name} title={p.name} aria-pressed={i === poster.palette} onClick={() => change({ palette: i })} key={p.name} className="group grid h-11 min-w-0 flex-1 place-items-center rounded-md"><span className={`flex size-8 overflow-hidden rounded-full transition-transform group-hover:scale-110 ${i === poster.palette ? 'ring-1 ring-[#e9e5db] ring-offset-3 ring-offset-panel' : ''}`} style={{ background: `conic-gradient(from 225deg, ${p.colors[0]} 0 50%, ${p.colors[2]} 50% 100%)` }} /></button>)}</div></div>
        <div className="grid gap-1 border-b border-line pb-1"><Range label="Twist" value={poster.twist} onChange={twist => change({ twist }, 'twist')} /><Range label="Density" value={poster.density} onChange={density => change({ density }, 'density')} /></div>
        <div className="grid min-w-0 grid-cols-1 gap-2 min-[408px]:grid-cols-[1.1fr_1fr] xl:grid-cols-[1.1fr_1fr]"><label className="grid min-w-0 gap-1 text-sm">Headline<input maxLength={32} disabled={linked} className={field} value={poster.headline} onChange={e => change({ headline: e.target.value }, 'headline')} /></label><label className="grid min-w-0 gap-1 text-sm">Type<select className={`${field} px-2`} value={poster.font} onChange={e => change({ font: e.target.value as Poster['font'] })}>{fonts.map(font => <option key={font}>{font}</option>)}</select></label></div>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-2 sm:col-span-2 xl:col-span-1"><button type="button" className={`${btn} -ml-2 ${poster.animate ? 'text-signal' : ''}`} onClick={() => change({ animate: !poster.animate })} aria-pressed={poster.animate}><Icon name={poster.animate ? 'pause' : 'play'} size={16} /> Animate</button><select aria-label="Playback speed" className="h-11 rounded-md border border-line bg-[#121211] px-2 font-mono text-sm text-muted" value={poster.speed} onChange={e => change({ speed: +e.target.value })}>{Array.from({ length: 12 }, (_, i) => (i + 1) / 4).map(v => <option key={v} value={v}>{Number.isInteger(v) ? `${v}.0` : v}×</option>)}</select></div>
      </div>
    </div>
  </section>
}

function Timer({ minutes, label, update, compact = false }: { minutes: number; label: string; update: (v: number) => void; compact?: boolean }) {
  const [remaining, setRemaining] = useState(minutes * 60)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [configured, setConfigured] = useState(minutes)
  const [ringMax, setRingMax] = useState(60)
  if (configured !== minutes) { setConfigured(minutes); setRemaining(minutes * 60); setDeadline(null) }
  useEffect(() => {
    if (deadline === null) return
    const tick = () => { const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); setRemaining(next); if (!next) setDeadline(null) }
    tick()
    const id = window.setInterval(tick, 150)
    return () => clearInterval(id)
  }, [deadline])
  const dial = (e: ReactPointerEvent<SVGSVGElement>, max: number) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5
    if (Math.hypot(x, y) < .29) return
    const fraction = ((Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)
    update(clamp(Math.round(fraction * max), 1, max))
  }
  const max = minutes > 60 ? 120 : 60
  const dialValue = (remaining / 60 / max) * 100
  const ringEnd = dialValue / 100 * Math.PI * 2
  const stamp = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`
  return <section className={panel}><SectionHeader icon="timer" title="Focus Timer" accent="#c6aaff" count={compact ? 'Linked output' : 'Time instrument'} />
    <div className={`grid items-center gap-5 p-4 sm:p-6 ${compact ? '' : 'md:grid-cols-[1.2fr_1fr] md:p-9'}`}>
      <div className="relative mx-auto grid w-full max-w-[340px] place-items-center">
        <svg viewBox="0 0 300 300" className="w-full touch-none rounded-full" role="slider" tabIndex={0} aria-label="Timer minutes" aria-valuemin={1} aria-valuemax={120} aria-valuenow={minutes}
          onPointerDown={e => { const r = e.currentTarget.getBoundingClientRect(); if (Math.hypot((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5) < .29) return; setRingMax(max); e.currentTarget.setPointerCapture(e.pointerId); dial(e, max) }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) dial(e, ringMax) }}
          onKeyDown={e => { if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) { e.preventDefault(); update(e.key === 'Home' ? 1 : e.key === 'End' ? 120 : clamp(minutes + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1), 1, 120)) } }}>
          <circle cx="150" cy="150" r="144" fill="#121211" stroke="#383635" />
          {Array.from({ length: 60 }, (_, i) => <line key={i} x1="150" x2="150" y1={i % 5 === 0 ? 21 : 25} y2="32" transform={`rotate(${i * 6} 150 150)`} stroke={i / 60 <= dialValue / 100 ? '#c6aaff' : '#57525b'} strokeWidth={i % 5 === 0 ? 2 : 1} />)}
          <circle cx="150" cy="150" r="106" fill="none" stroke="#37313f" strokeWidth="8" />
          <circle cx="150" cy="150" r="106" fill="none" stroke="#c6aaff" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={`${dialValue} 100`} transform="rotate(-90 150 150)" />
          <circle cx={150 + 106 * Math.sin(ringEnd)} cy={150 - 106 * Math.cos(ringEnd)} r="7" fill="#e2d2ff" />
        </svg>
        <div className="pointer-events-none absolute grid w-[57%] gap-1 text-center"><span className={micro}>{deadline ? 'In progress' : remaining === 0 ? 'Complete' : 'Set time'}</span><span className="font-mono text-[clamp(29px,6vw,55px)] leading-none tracking-[-.09em] text-[#eee4ff]">{stamp}</span></div>
      </div>
      <div className="grid gap-4"><div><p className={`${micro} text-[#c6aaff]`}>Current session</p><h3 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{label}</h3></div>
        <div className="flex flex-wrap gap-2">{[3, 5, 12, 25].map(n => <button type="button" className={`${bounded} ${minutes === n ? 'border-[#796697] text-[#e2d2ff]' : ''}`} aria-pressed={minutes === n} onClick={() => { update(n); setRemaining(n * 60); setDeadline(null) }} key={n}>{n} min</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" className={bounded} aria-label="Subtract one minute" onClick={() => update(clamp(minutes - 1, 1, 120))}><Icon name="minus" /></button><button type="button" className={bounded} aria-label="Add one minute" onClick={() => update(clamp(minutes + 1, 1, 120))}><Icon name="plus" /></button><button type="button" className={`${btn} bg-[#c6aaff] text-[#16121c] hover:bg-[#dcc8ff]`} onClick={() => deadline ? setDeadline(null) : setDeadline(Date.now() + (remaining || minutes * 60) * 1000)}><Icon name={deadline ? 'pause' : 'play'} />{deadline ? 'Pause' : remaining < minutes * 60 && remaining > 0 ? 'Resume' : 'Start'}</button><button type="button" className={btn} aria-label="Reset timer" onClick={() => { setDeadline(null); setRemaining(minutes * 60) }}><Icon name="reset" /></button></div>
        <p className="text-sm text-muted">Drag the outer ring to set your time.</p>
      </div>
    </div>
  </section>
}

const wheelColors = ['#ffa7cb', '#c5ee76', '#8ca8ff', '#ff8e61', '#cfb3ff', '#feed8a', '#8be3ce', '#eea6ff', '#e9bc8b', '#a8c6ec']
function Wheel({ choices, winner, choose, edit, compact = false }: { choices: string[]; winner: string; choose: (s: string) => void; edit: (choices: string[], merge?: string, winner?: string) => void; compact?: boolean }) {
  const [angle, setAngle] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const timeout = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timeout.current), [])
  const sector = 360 / choices.length
  const xy = (deg: number, r: number) => [150 + r * Math.sin(deg * Math.PI / 180), 150 - r * Math.cos(deg * Math.PI / 180)]
  const spin = () => {
    const index = Math.floor(Math.random() * choices.length)
    const dest = (360 - (index + .5) * sector) % 360
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setAngle(a => a + 360 * 4 + ((dest - a % 360 + 360) % 360))
    if (reduced) { choose(choices[index]); return }
    setSpinning(true)
    timeout.current = window.setTimeout(() => { setSpinning(false); choose(choices[index]) }, 2200)
  }
  return <section className={panel}><SectionHeader icon="wheel" title="Choice Wheel" accent="#ffa7cb" count={compact ? 'Linked input' : 'Chance instrument'} />
    <div className={`grid items-center gap-5 p-4 sm:p-6 ${compact ? 'sm:grid-cols-[1fr_1fr] lg:grid-cols-1' : 'md:grid-cols-[1.2fr_1fr] md:p-9'}`}>
      <div className="relative mx-auto w-full max-w-[335px]">
        <svg viewBox="0 0 300 300" className="w-full" role="img" aria-label={`Wheel with ${choices.length} choices`}>
          <circle cx="150" cy="150" r="143" fill="#101010" stroke="#45423f" />
          <g style={{ transformOrigin: '150px 150px', transform: `rotate(${angle}deg)`, transition: 'transform 2.2s cubic-bezier(.14,.67,.11,1)' }}>
            {choices.map((choice, i) => { const start = i * sector, mid = start + sector / 2; const [x, y] = xy(mid, 82); return <g key={i}><path d={`M150 150L${xy(start, 130)} A130 130 0 ${sector > 180 ? 1 : 0} 1 ${xy(start + sector, 130)} Z`} fill={wheelColors[i]} stroke="#1c1718" strokeWidth="2" /><text x={x} y={y} transform={`rotate(${mid > 180 ? mid - 270 : mid - 90} ${x} ${y})`} dominantBaseline="middle" textAnchor="middle" fill="#17141a" fontSize={choices.length > 6 ? 11 : 13} fontWeight="800">{choice.length > 17 ? `${choice.slice(0, 16)}…` : choice}</text></g> })}
          </g><circle cx="150" cy="150" r="21" fill="#171617" stroke="#f7ddee" strokeWidth="2" /><circle cx="150" cy="150" r="5" fill="#ffa7cb" /><path d="M137 4h26l-13 31Z" fill="#fff3f7" stroke="#171617" strokeWidth="2" />
        </svg>
      </div>
      <div className="grid min-w-0 gap-3"><div aria-live="polite"><p className={`${micro} text-[#ffa7cb]`}>{spinning ? 'In motion' : winner ? 'Selected' : 'Awaiting spin'}</p><h3 className="mt-1 text-2xl font-semibold tracking-tight">{spinning ? 'Round it goes…' : winner || 'What’s it going to be?'}</h3></div>
        <div className="grid gap-1.5">{choices.map((choice, i) => <div className="flex min-w-0 items-center gap-2" key={i}><span className="size-2.5 shrink-0 rounded-full" style={{ background: wheelColors[i] }} /><input aria-label={`Choice ${i + 1}`} value={choice} disabled={spinning} maxLength={30} onChange={e => { const v = e.target.value; edit(choices.map((c, j) => i === j ? v : c), `choice-${i}`, winner && winner === choice ? v : winner) }} className={field} /><button type="button" aria-label={`Remove choice ${i + 1}`} disabled={choices.length <= 2 || spinning} className={btn} onClick={() => { setAngle(0); edit(choices.filter((_, j) => i !== j), undefined, winner === choice ? '' : winner) }}><Icon name="close" size={15} /></button></div>)}</div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={choices.length >= 10 || spinning} className={bounded} onClick={() => { setAngle(0); edit([...choices, `Choice ${choices.length + 1}`], undefined, '') }}><Icon name="plus" size={16} />Add choice</button><button type="button" disabled={spinning || choices.some(c => !c.trim())} className={`${btn} bg-[#ffa7cb] text-[#1c131a] hover:bg-[#ffc4df]`} onClick={spin}><Icon name="wheel" size={16} />Spin wheel</button></div>
      </div>
    </div>
  </section>
}

const activities = [
  { names: ['Coffee in Logan Square', 'Coffee & breakfast'], detail: 'Start slow with a good cup.', color: '#ff986b', icon: 'clock' },
  { names: ['Art Institute of Chicago', 'Local art museum'], detail: 'Leave room to wander.', color: '#c7adff', icon: 'poster' },
  { names: ['Lunch in the West Loop', 'Neighborhood lunch'], detail: 'A table worth taking your time at.', color: '#ffa7cb', icon: 'wheel' },
  { names: ['Riverwalk & architecture', 'Scenic city walk'], detail: 'Get a different view of the city.', color: '#7fa5ff', icon: 'triangle' },
  { names: ['Dinner & live jazz', 'Dinner & live music'], detail: 'End on a high note.', color: '#c5ee76', icon: 'play' },
] as const
function Planner({ scene, change, makePoster }: { scene: Scene; change: (changes: Partial<Scene>, merge?: string) => void; makePoster: () => void }) {
  const drag = useRef<{ x: number; current: number[]; width: number } | null>(null)
  const timeline = useRef<HTMLDivElement>(null)
  const durations = scene.durations
  const total = durations.reduce((a, b) => a + b, 0)
  const time = (elapsed: number) => {
    const [h, m] = scene.start.split(':').map(Number); const n = ((h * 60 + m + elapsed) % 1440)
    return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
  }
  const resize = (i: number, shift: number, base = durations) => {
    const d = clamp(shift, 15 - base[i], base[i + 1] - 15)
    change({ durations: base.map((v, j) => j === i ? v + d : j === i + 1 ? v - d : v) }, `divider-${i}`)
  }
  return <section className={panel}><SectionHeader icon="planner" title="Day Planner" accent="#8ca8ff" count="Time allocation"><button type="button" className={bounded} onClick={makePoster}><Icon name="poster" size={16} />Make travel poster</button></SectionHeader>
    <div className="grid gap-5 p-4 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className={`${micro} text-[#8ca8ff]`}>One day / {total / 60} hours</p><h3 className="mt-1 text-3xl font-bold tracking-[-.05em] sm:text-5xl">A day in {scene.city}</h3></div><label className="grid gap-1 text-sm text-muted">Start time<input type="time" className={field} value={scene.start} onChange={e => { if (e.target.value) change({ start: e.target.value }) }} /></label></div>
      <div><div className="relative flex h-14 rounded-lg bg-[#101010]" ref={timeline}>
        {durations.map((d, i) => <div key={i} className="relative grid min-w-0 place-items-center overflow-hidden border-r border-[#171717] first:rounded-l-lg last:rounded-r-lg last:border-0" style={{ width: `${d / total * 100}%`, background: activities[i].color, color: '#17171a' }}><Icon name={activities[i].icon} size={17} /></div>)}
        {durations.slice(0, -1).map((_, i) => <button type="button" key={i} aria-label={`Adjust time between activity ${i + 1} and ${i + 2}. Use left and right arrows.`} className="absolute top-0 z-10 grid h-14 w-9 -translate-x-1/2 touch-none cursor-ew-resize place-items-center rounded-md sm:w-11" style={{ left: `${durations.slice(0, i + 1).reduce((a, b) => a + b, 0) / total * 100}%` }}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, current: durations, width: timeline.current?.clientWidth || 1 } }} onPointerMove={e => { if (drag.current) resize(i, Math.round((e.clientX - drag.current.x) / drag.current.width * total / 5) * 5, drag.current.current) }} onLostPointerCapture={() => { drag.current = null }} onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); resize(i, e.key === 'ArrowLeft' ? -5 : 5) } }}><span className="h-7 w-2 rounded-full border border-white/60 bg-[#222226] shadow-[0_0_0_2px_#22222644]" /></button>)}
      </div><div className="mt-2 flex justify-between font-mono text-sm text-muted"><span>{time(0)}</span><span>{time(total)}</span></div></div>
      <div className="divide-y divide-line">{activities.map((a, i) => <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-3" key={a.detail}><span className="grid size-9 place-items-center rounded-md" style={{ color: a.color, background: `${a.color}21` }}><Icon name={a.icon} size={17} /></span><div className="min-w-0"><p className="text-sm font-semibold">{a.names[scene.city.toLowerCase() === 'chicago' ? 0 : 1]}</p><p className="text-sm text-muted">{a.detail}</p></div><div className="text-right font-mono text-sm"><p>{time(durations.slice(0, i).reduce((x, y) => x + y, 0))}</p><p className="text-muted">{durations[i]} min</p></div></div>)}</div>
      <p className="text-sm text-muted">Drag a divider to trade time between neighboring activities.</p>
    </div>
  </section>
}

const destinations = [
  { name: 'Asheville', region: 'North Carolina', scores: [97, 78, 67] },
  { name: 'Santa Fe', region: 'New Mexico', scores: [83, 99, 61] },
  { name: 'Milwaukee', region: 'Wisconsin', scores: [57, 86, 96] },
  { name: 'Bend', region: 'Oregon', scores: [100, 56, 71] },
]
const vertices = [[160, 32], [32, 254], [288, 254]]
const priorities = ['Outdoors', 'Culture', 'Value']
function Getaway({ point, update, plan }: { point: Scene['point']; update: (p: Scene['point']) => void; plan: (city: string) => void }) {
  const rank = destinations.map(d => ({ ...d, score: d.scores.reduce((sum, n, i) => sum + n * point[i], 0) })).sort((a, b) => b.score - a.score)
  const x = point.reduce((s, n, i) => s + n * vertices[i][0], 0), y = point.reduce((s, n, i) => s + n * vertices[i][1], 0)
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const matrix = e.currentTarget.getScreenCTM(); if (!matrix) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    const a = (254 - p.y) / 222, c = (p.x - 32 - 128 * a) / 256, b = 1 - a - c
    const vals = [Math.max(0, a), Math.max(0, b), Math.max(0, c)], sum = vals.reduce((h, j) => h + j, 0)
    update(vals.map(v => v / sum) as Scene['point'])
  }
  return <section className={panel}><SectionHeader icon="triangle" title="Weekend Getaway" accent="#c5ee76" count="Priority mapper" />
    <div className="grid items-center gap-6 p-4 sm:p-7 lg:grid-cols-[1fr_1fr]">
      <div className="mx-auto w-full max-w-[370px]"><p className={`${micro} text-center text-[#c5ee76]`}>Balance your priorities</p><svg viewBox="0 0 320 290" className="w-full touch-none cursor-crosshair" role="img" aria-label="Drag inside the triangle to balance your priorities, or use the sliders below."
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e) }}>
        <path d="M160 32 32 254h256Z" fill="#202717" stroke="#82985d" />
        {[.2, .4, .6, .8].map(t => <g key={t} stroke="#454f36" strokeWidth=".75"><path d={`M${32 + 128 * t} ${254 - 222 * t}H${288 - 128 * t} M${32 + 256 * t} 254L${160 - 128 * t} ${32 + 222 * t} M${288 - 256 * t} 254L${160 + 128 * t} ${32 + 222 * t}`} /></g>)}
        <path d={`M160 32L${x} ${y} 32 254M${x} ${y} 288 254`} fill="none" stroke="#96b161" strokeDasharray="3 4" /><circle cx={x} cy={y} r="13" fill="#c5ee76" stroke="#111110" strokeWidth="3" />
        <g fill="#efefe4" fontSize="13" fontFamily="Inter, sans-serif"><text x="160" y="21" textAnchor="middle">Outdoors</text><text x="32" y="278" textAnchor="middle">Culture</text><text x="288" y="278" textAnchor="middle">Value</text></g>
      </svg><div className="grid grid-cols-3 gap-3">{priorities.map((s, i) => <Range key={s} label={s} value={Math.round(point[i] * 100)} display={`${Math.round(point[i] * 100)}%`} onChange={v => { const a = v / 100, rest = 1 - point[i]; update(point.map((n, j) => i === j ? a : rest > 0 ? n / rest * (1 - a) : (1 - a) / 2) as Scene['point']) }} />)}</div></div>
      <div className="grid gap-2"><p className={`${micro} pb-1`}>Live ranking</p>{rank.map((d, i) => <div key={d.name} className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border p-3 ${i === 0 ? 'border-[#72904a] bg-[#252e1b]' : 'border-line bg-[#141413]'}`}><span className="font-mono text-sm text-muted">0{i + 1}</span><div><p className="font-semibold">{d.name}</p><p className="text-sm text-muted">{d.region}</p></div><span className={`font-mono text-xl ${i === 0 ? 'text-[#c5ee76]' : ''}`}>{Math.round(d.score)}<span className="text-sm">%</span></span></div>)}<button type="button" className={`${btn} mt-2 justify-between bg-[#c5ee76] text-[#182212] hover:bg-[#d9f6a2]`} onClick={() => plan(rank[0].name)}>Plan a day in {rank[0].name}<Icon name="arrow" /></button></div>
    </div>
  </section>
}

const suggestions: Record<Kind, string[]> = {
  poster: ['Make it more electric blue', 'Try a bloom form', 'Animate the artwork'],
  timer: ['Give me 5 minutes', 'Set a 25-minute timer'],
  wheel: ['Choose between coffee, tea or matcha', 'Try a drawing challenge'],
  planner: ['Plan a day in Chicago', 'Plan a day in Santa Fe'],
  triangle: ['Plan a day in Asheville', 'Plan a day in Santa Fe'],
  combo: ['Make the poster electric blue', 'Set a 5-minute timer'],
  drawing: ['Set a 3-minute timer', 'Set a 12-minute timer'],
}

type Saved = { id: number; name: string; scene: Scene }
function App() {
  const [history, setHistory] = useState({ items: [initial], index: 0 })
  const scene = history.items[history.index]
  const [input, setInput] = useState('')
  const [note, setNote] = useState('')
  const [revision, setRevision] = useState(0)
  const [saved, setSaved] = useState<Saved[]>([])
  const [mobileNav, setMobileNav] = useState(false)
  const [dialog, setDialog] = useState<'help' | 'saved'>('help')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const composer = useRef<HTMLInputElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const last = useRef({ key: '', time: 0 })
  const active = examples.find(e => e.kind === scene.kind)
  const alreadySaved = saved.some(s => s.scene === scene)
  const isLinked = scene.kind === 'combo' || scene.kind === 'drawing'
  function commit(next: Scene | ((s: Scene) => Scene), merge = '') {
    const now = Date.now()
    const group = Boolean(merge && last.current.key === merge && now - last.current.time < 750)
    last.current = { key: merge, time: now }
    setHistory(h => {
      const value = typeof next === 'function' ? next(h.items[h.index]) : next
      const items = [...h.items.slice(0, group && h.index > 0 ? h.index : h.index + 1), value].slice(-100)
      return { items, index: items.length - 1 }
    })
  }
  const change = (patch: Partial<Scene>, merge?: string) => commit(s => ({ ...s, ...patch }), merge)
  const changePoster = (patch: Partial<Poster>, merge?: string) => commit(s => ({ ...s, poster: { ...s.poster, ...patch } }), merge)
  function navigate(next: Scene, remount = true) {
    commit(next); setNote(''); setInput(''); setMobileNav(false)
    if (remount) { setRevision(v => v + 1); stage.current?.scrollTo({ top: 0 }) }
  }
  function submit(text: string) {
    if (!text.trim()) return
    const next = parsePrompt(text.trim(), scene)
    if (!next) { setNote("This local demo can remix the poster or build one of the example experiences. Try a suggested prompt."); return }
    navigate(next, next.kind !== scene.kind || !isLinked && next.kind !== 'poster')
  }
  function save() {
    if (!alreadySaved && active) { setSaved(s => [...s, { id: Date.now(), name: scene.kind === 'poster' ? scene.poster.headline || 'Untitled poster' : active.title, scene }]); setNote('Saved to this session’s collection.') }
    else if (alreadySaved) openDialog('saved')
  }
  function travelPoster() {
    navigate({ ...empty, kind: 'poster', prompt: `Make a travel poster for ${scene.city}.`, poster: { ...defaultPoster, headline: scene.city, palette: 1, form: 'Wave' } })
  }
  function openDialog(which: 'help' | 'saved') { setDialog(which); dialogRef.current?.showModal() }
  function step(delta: number) { last.current = { key: '', time: 0 }; setNote(''); setHistory(h => ({ ...h, index: clamp(h.index + delta, 0, h.items.length - 1) })) }
  const surprise = () => {
    const pool = examples.filter(e => e.kind !== scene.kind)
    submit(pool[Math.floor(Math.random() * pool.length)].prompt)
  }
  const timer = <Timer key={`timer-${revision}`} minutes={scene.minutes} label={isLinked ? scene.winner || (scene.kind === 'drawing' ? 'Drawing challenge' : 'Improv session') : 'Focus session'} update={minutes => change({ minutes }, 'minutes')} compact={isLinked} />
  const wheel = <Wheel key={`wheel-${revision}`} choices={scene.choices} winner={scene.winner} choose={winner => change({ winner })} edit={(choices, merge, winner) => change({ choices, winner: winner ?? scene.winner }, merge)} compact={isLinked} />
  const poster = <PosterMixer poster={scene.kind === 'combo' && scene.winner ? { ...scene.poster, headline: scene.winner } : scene.poster} change={changePoster} save={save} saved={alreadySaved} linked={scene.kind === 'combo' && Boolean(scene.winner)} />
  return <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
    <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line bg-[#151514] px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-5"><button type="button" aria-label="Toggle examples" aria-expanded={mobileNav} onClick={() => setMobileNav(v => !v)} className={`${btn} px-2 lg:hidden`}><Icon name="menu" /></button>
        <div className="flex shrink-0 items-center gap-2.5"><span className="grid size-[31px] place-items-center rounded-[7px] bg-signal text-[#161310]" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 19 12 5M12 19l6-14" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" /></svg></span><span className="text-[20px] font-extrabold tracking-[-.065em]">Say <span className="text-signal">/</span> Play</span></div>
        <span className={`${micro} hidden border-l border-line pl-5 md:inline`}>Generative interface lab</span>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-3"><span className="flex items-center gap-2 rounded-md border border-[#3c4132] bg-[#24291e] px-2.5 py-1.5 font-mono text-xs font-medium text-[#d0e4b8]"><span className="size-1.5 rounded-full bg-[#b4e47c]" /> Local demo</span><button type="button" className={`${btn} text-muted`} aria-label="How it works" onClick={() => openDialog('help')}><Icon name="help" size={17} /><span className="hidden sm:inline">How it works</span></button></div>
    </header>
    <div className="relative flex min-h-0 flex-1">
      <aside className={`${mobileNav ? 'absolute inset-x-0 top-0 z-20 flex max-h-[calc(100dvh-64px)] shadow-2xl' : 'hidden'} w-full shrink-0 flex-col overflow-y-auto border-r border-line bg-[#151514] p-4 lg:static lg:flex lg:w-[228px] xl:w-[246px] xl:p-5`} aria-label="Playground navigation">
        <button type="button" className={`${btn} w-full justify-start border border-[#474541] bg-[#272624] px-3.5 font-semibold`} onClick={() => { navigate(empty); composer.current?.focus() }}><Icon name="plus" size={18} /> New conversation</button>
        <div className="mt-7"><div className={`${micro} flex items-center justify-between px-1 pb-2`}><span>Try a prompt</span><span>01—05</span></div>
          <nav className="grid gap-1" aria-label="Example prompts">{examples.slice(0, 5).map(e => <button key={e.kind} type="button" aria-current={scene.kind === e.kind ? 'true' : undefined} title={e.prompt} className={`flex min-h-[52px] w-full items-center gap-2.5 rounded-[8px] border px-2 text-left transition-colors ${scene.kind === e.kind ? 'border-[#513329] bg-[#302019]' : 'border-transparent hover:bg-[#242423]'}`} onClick={() => submit(e.prompt)}>
            <span className="grid size-[33px] shrink-0 place-items-center rounded-md" style={{ color: e.accent, background: `${e.accent}19` }}><Icon name={e.kind as IconName} size={17} /></span><span className="min-w-0"><span className="block text-sm font-semibold tracking-[-.025em]">{e.title}</span><span className="block text-sm leading-[1.2] text-muted">{e.desc}</span></span></button>)}</nav>
        </div>
        <div className="mt-6 border-t border-line pt-5"><p className={`${micro} px-1 pb-2`}>Combinations</p>{examples.slice(5).map(e => <button key={e.kind} type="button" aria-current={scene.kind === e.kind ? 'true' : undefined} className={`flex min-h-[50px] w-full items-center gap-2.5 rounded-[8px] px-2 text-left ${scene.kind === e.kind ? 'bg-[#30242a]' : 'hover:bg-[#242423]'}`} title={e.prompt} onClick={() => submit(e.prompt)}><span className="grid size-[33px] shrink-0 place-items-center rounded-md bg-[#2e2630]" style={{ color: e.accent }}><Icon name="combo" size={17} /></span><span><span className="block text-sm font-semibold tracking-[-.025em]">{e.title}</span><span className="block text-sm text-muted">{e.desc}</span></span></button>)}</div>
        <div className="mt-auto grid gap-1 pt-6"><button type="button" className={`${btn} justify-start px-2 text-muted`} onClick={() => openDialog('saved')}><Icon name="save" size={17} />Saved experiments{saved.length > 0 && <span className="ml-auto font-mono text-xs text-signal">{saved.length}</span>}</button><button type="button" className={`${btn} justify-start border border-dashed border-[#484039] px-2 text-[#ff9a7a]`} onClick={surprise}><Icon name="shuffle" size={17} />Surprise me<Icon name="arrow" size={13} /></button></div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 lg:overflow-y-auto [scrollbar-color:#494640_transparent]" ref={stage}>
          <div className="mx-auto w-full max-w-[1460px] px-3 pb-5 pt-4 sm:px-6 lg:px-7 xl:px-8">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line pb-2">
              <div className={`${micro} flex items-center gap-2`}><span>Playground</span><span className="text-[#73736e]">/</span><span className="text-[#e4e2dc]">{active?.title ?? 'New conversation'}</span></div>
              <div className="flex items-center gap-0.5"><span className={`${micro} mr-1 hidden sm:inline`}>Version {String(history.index + 1).padStart(2, '0')}</span><button type="button" aria-label="Undo" title="Undo" className={`${btn} px-2 text-muted`} disabled={history.index === 0} onClick={() => step(-1)}><Icon name="undo" size={17} /></button><button type="button" aria-label="Redo" title="Redo" className={`${btn} px-2 text-muted`} disabled={history.index === history.items.length - 1} onClick={() => step(1)}><Icon name="redo" size={17} /></button>{active && scene.kind !== 'poster' && scene.kind !== 'combo' && <button type="button" aria-label="Save current experiment" title="Save experiment" className={`${btn} px-2 text-muted`} onClick={save}><Icon name={alreadySaved ? 'check' : 'save'} size={17} /></button>}</div>
            </div>
            {scene.kind === 'empty' ? <div className="animate-arrive py-12 sm:py-17">
              <p className={`${micro} mb-4 text-signal`}>01 / Open canvas</p><h1 className="max-w-3xl text-[clamp(44px,7.3vw,105px)] font-extrabold leading-[.94] tracking-[-.085em]">Type a thought.<br /><span className="text-signal">Touch the result.</span></h1>
              <p className="mt-5 max-w-lg text-base text-muted">Start with an idea. Say / Play turns it into something you can shape, spin, tune, or put in motion.</p>
              <div className="mt-8 grid max-w-3xl gap-2 sm:grid-cols-2">{[examples[0], examples[3], examples[5], examples[6]].map(e => <button key={e.kind} type="button" className={`${bounded} justify-between py-2.5 text-left`} onClick={() => submit(e.prompt)}><span>{e.prompt}</span><span className="shrink-0" style={{ color: e.accent }}><Icon name="arrow" size={16} /></span></button>)}</div>
            </div> : <>
              <div className="flex items-center justify-between gap-2 py-3 sm:gap-4">
                <div className="hidden shrink-0 items-center gap-2 sm:flex"><span className="size-2 rounded-full bg-signal" /><span className={micro}>{isLinked ? 'Connected experiment' : 'Generated experience'}</span></div>
                <div className="ml-auto flex min-w-0 items-center gap-2 rounded-lg border border-line bg-[#20201e] px-3 py-2 text-sm"><span className={`${micro} shrink-0 text-[#ff9879]`}>You</span><p className="min-w-0 break-words">{scene.prompt}</p></div>
              </div>
              <div key={`${scene.kind}-${revision}`} className="animate-arrive">
                {scene.kind === 'poster' && poster}
                {scene.kind === 'timer' && timer}
                {scene.kind === 'wheel' && wheel}
                {scene.kind === 'planner' && <Planner scene={scene} change={change} makePoster={travelPoster} />}
                {scene.kind === 'triangle' && <Getaway point={scene.point} update={point => change({ point }, 'priorities')} plan={city => navigate({ ...empty, kind: 'planner', city, prompt: `Plan a day in ${city}.` })} />}
                {isLinked && <div className="grid gap-3">
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#4b3849] bg-[#211b22] px-4 py-3"><span className="text-[#ffa7cb]"><Icon name="combo" /></span><p className="text-sm font-semibold">Live link</p><p className="text-sm text-muted" role="status">{scene.winner ? `${scene.winner} → ${scene.kind === 'combo' ? 'poster + timer' : 'timer'}` : `Spin to send the winner to the ${scene.kind === 'combo' ? 'poster and timer' : 'timer'}.`}</p></div>
                  <div className="grid items-start gap-3 lg:grid-cols-2">{wheel}{timer}</div>{scene.kind === 'combo' && poster}
                </div>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2"><span className={`${micro} mr-1`}>Try next</span>{suggestions[scene.kind].map(s => <button key={s} type="button" className={`${btn} min-h-11 border border-line bg-[#1b1b1a] text-[#dddcd6]`} onClick={() => submit(s)}>{s}<Icon name="arrow" size={13} /></button>)}</div>
            </>}
          </div>
        </div>
        <div className="sticky bottom-0 z-10 shrink-0 border-t border-line bg-[#151514] px-3 pb-3 pt-3 sm:px-6 lg:px-7 xl:px-8">
          <div className="mx-auto max-w-[1396px]">
            {note && <div className="mb-2 flex items-center justify-between gap-2 text-sm text-[#ffac90]" role="status"><span>{note}</span><button className={btn} type="button" aria-label="Dismiss message" onClick={() => setNote('')}><Icon name="close" size={15} /></button></div>}
            <form className="flex min-h-[56px] items-center gap-2 rounded-[10px] border border-[#46443e] bg-[#222220] p-1.5 pl-3 focus-within:border-[#a8654d] sm:gap-3 sm:pl-4" onSubmit={(e: FormEvent) => { e.preventDefault(); submit(input) }}>
              <span className="shrink-0 font-mono text-[21px] font-semibold leading-none text-signal" aria-hidden="true">/</span>
              <input ref={composer} className="min-h-11 min-w-0 flex-1 rounded-sm text-sm placeholder:text-[#acaba4]" type="text" value={input} onChange={e => setInput(e.target.value)} aria-label="Describe an interactive experience" placeholder={active ? 'Describe what to make or change…' : 'Describe something you want to play with…'} />
              <button type="submit" disabled={!input.trim()} className="grid size-11 shrink-0 place-items-center rounded-[7px] bg-signal text-[#19120f] transition-colors hover:bg-[#ff8d69] disabled:bg-[#db6946] disabled:text-[#2b1b15]" aria-label="Send prompt"><Icon name="send" size={20} /></button>
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1"><span className={micro}>Type a thought. Get something you can touch.</span><span className={`${micro} hidden sm:inline`}>A2UI / Local playground</span></div>
          </div>
        </div>
      </main>
    </div>
    <dialog ref={dialogRef} className="m-auto w-[min(92vw,520px)] rounded-2xl border border-line bg-panel text-[#f4f3ee] backdrop:bg-black/70" aria-labelledby="dialog-title">
      <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3"><h2 id="dialog-title" className="text-lg font-semibold">{dialog === 'help' ? 'How it works' : 'Saved experiments'}</h2><button type="button" className={btn} aria-label="Close dialog" onClick={() => dialogRef.current?.close()}><Icon name="close" /></button></div>
      <div className="grid gap-4 p-5">{dialog === 'help' ? <>
        <p className="text-sm leading-relaxed text-muted">Say / Play answers with an interface instead of a paragraph. A2UI is a way for an agent to assemble components and connect their behavior. This local prototype simulates that with a fixed toolkit.</p>
        {['Type a prompt or load an example.', 'Play with the result directly, or ask for a change.', 'Try Secret Identity to see one action update multiple tools.'].map((line, i) => <div key={line} className="flex gap-3 text-sm"><span className="font-mono text-signal">0{i + 1}</span>{line}</div>)}
      </> : <><p className="text-sm text-muted">Saved for this session only. Refreshing clears the collection.</p>{saved.length ? saved.map(s => <div key={s.id} className="flex items-center gap-2"><button type="button" className={`${bounded} flex-1 justify-between text-left`} onClick={() => { navigate(s.scene); dialogRef.current?.close() }}>{s.name}<Icon name="arrow" size={16} /></button><button type="button" className={btn} aria-label={`Remove ${s.name}`} onClick={() => setSaved(list => list.filter(item => item.id !== s.id))}><Icon name="close" size={16} /></button></div>) : <p className="text-sm">No experiments saved yet. Use the bookmark in the workspace to keep one.</p>}</>}</div>
    </dialog>
  </div>
}

export default App
