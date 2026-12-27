import { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { A2uiSurface } from '@a2ui/react';
import {
  ArrowUp,
  Timer,
  Disc3,
  Dices,
  CalendarDays,
  GalleryVerticalEnd,
  CodeXml,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Map,
  CornerDownRight,
  ArrowUpRight,
  RotateCcw,
  Check,
  ChevronDown,
  Layers3,
  Sparkles,
  Square,
} from 'lucide-react';
import { Typeface } from './type';
import { compose, local, type Composition } from './plan';
import { preset, family, families, type Recipe } from './catalog';
import { Chat } from './surfaces';
import saved from './saved.json';
import { examples, interpret, ranked, type Kind, type Data } from './model';
import '@fontsource-variable/dm-sans';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/anton/latin.css';
import './style.css';
import './motion.css';
import './dashboard.css';
import './composition.css';
import './chat.css';

type BuildSource = 'local' | 'luna' | 'example';
type Version = { recipe: Recipe; prompt: string; reply: string; data: Data; source: BuildSource };
type Turn = { id: string; kind: Kind; versions: Version[]; index: number };
const prompts = [
  { kind: 'poster', label: 'Make a poster', short: 'Poster', Icon: GalleryVerticalEnd },
  { kind: 'day', label: 'Plan my day', short: 'Day', Icon: CalendarDays },
  { kind: 'trip', label: 'Pick a getaway', short: 'Trip', Icon: Map },
  { kind: 'timer', label: 'Focus timer', short: 'Timer', Icon: Timer },
  { kind: 'wheel', label: 'Spin a wheel', short: 'Wheel', Icon: Disc3 },
] as const;
const headings = {
  poster: 'Poster mixer',
  day: 'Day planner',
  trip: 'Weekend picks',
  timer: 'Focus timer',
  wheel: 'Choice wheel',
};
const suggestions = {
  timer: ['Add 5 minutes', 'Reset timer', 'Start timer'],
  wheel: ['Spin again', 'Add an option', 'Reset wheel'],
  poster: ['Make it blue', 'Try a wave', 'Animate it'],
  day: ['Start at 11 am', 'Another hour outside', 'More time for dinner'],
  trip: ['Put nature first', 'Keep it cheap', 'More culture'],
};
function Mark() {
  return <span className="chat-mark"><Sparkles size={17} aria-hidden="true" /></span>;
}

const buildLabels = { local: 'Built with local rules', luna: 'Built with Luna', example: 'Example build' };
const partLabel = (part: string) => part.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

function Bubble({ turn: t, chat, replay }: { turn: Turn; chat: Chat; replay: number }) {
  const [step, setStep] = useState(0);
  const v = t.versions[t.index];
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      chat.finish(t.id);
      setStep(2);
      return;
    }
    setStep(0);
    const controls = setTimeout(() => {
      chat.finish(t.id);
      setStep(1);
    }, 400);
    const done = setTimeout(() => setStep(2), 1000);
    return () => {
      clearTimeout(controls);
      clearTimeout(done);
    };
  }, [chat, t.id, replay]);
  const building = step < 2 && t.versions.length === 1;
  const groups = families(v.recipe);
  const count = v.recipe.parts.length;
  return (
    <div className="assistant-turn">
      <Mark />
      <div className="assistant-copy">
        <div className="assistant-name">Say / Play</div>
        <p className="assistant-text">{v.reply}</p>
        <details className="build-details" key={`${t.index}-${replay}`}>
          <summary>
            <span className={building ? 'build-signal is-working' : 'build-signal'}>
              {building ? <Sparkles size={15} /> : <Check size={15} />}
            </span>
            <span role="status">
              {building ? (step ? 'Connecting controls…' : 'Assembling your card…') : buildLabels[v.source]}
            </span>
            <span className="build-count">{count} {count === 1 ? 'component' : 'components'}</span>
            <ChevronDown size={15} className="build-chevron" />
          </summary>
          <ul>
            <li><Check size={15} /> <span>Selected {groups.map((kind) => headings[kind].toLowerCase()).join(' and ')}</span></li>
            <li><Layers3 size={15} /> <span>{building && !step ? 'Preparing' : 'Added'} {v.recipe.parts.map(partLabel).join(', ')}</span></li>
            {!!v.recipe.links.length && <li><Sparkles size={15} /> <span>{building && !step ? 'Preparing' : 'Connected'} {v.recipe.links.length} live {v.recipe.links.length === 1 ? 'link' : 'links'}</span></li>}
          </ul>
        </details>
      </div>
    </div>
  );
}
function App() {
  const action = useRef((_: string, __: string) => {});
  const [chat] = useState(() => new Chat((e) => action.current(e.name, e.surfaceId)));
  const [turns, setTurns] = useState<Turn[]>(() => {
    const id = new URLSearchParams(location.search).get('mix');
    const example = saved.find(item => item.id === id);
    const result: Composition | string = example ? compose(example.plan) : interpret(examples.poster)!;
    if (typeof result === 'string') return [];
    const {kind, data, reply} = result;
    const recipe = result.recipe ?? preset(kind,data);
    const prompt = example?.prompt ?? examples.poster;
    return [{ id:chat.create(recipe,data), kind, index:0, versions:[{recipe,prompt,reply,data,source:'example'}] }];
  });
  const [text, setText] = useState(''),
    [menu, setMenu] = useState(false),
    [selection, select] = useState(0);
  const [replay, rebuild] = useState<Record<string, number>>({});
  const [available, enable] = useState(false);
  const [model, setModelMode] = useState(false);
  const [waiting, pending] = useState('');
  const [notice, inform] = useState('');
  const request = useRef<AbortController | null>(null);
  function cancel() {
    request.current?.abort();
    request.current = null;
    pending('');
  }
  useEffect(() => {
    fetch('/api/compose')
      .then((r) => r.json())
      .then((d) => enable(d.available === true))
      .catch(() => {});
    return () => request.current?.abort();
  }, []);
  useEffect(() => {
    if (waiting && scroll.current)
      scroll.current.scrollTo({
        top: scroll.current.scrollHeight,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
  }, [waiting]);
  async function submit(idea?: string) {
    if (!idea && menu && options[selection]) return send(example(options[selection].kind));
    const prompt = idea ?? text.trim();
    if (!prompt || waiting) return;
    if (
      !model ||
      /^(undo|redo|reset|spin again|start timer|pause timer|resume timer|previous version|next version)$/i.test(
        prompt,
      )
    )
      return send(prompt);
    cancel();
    const task = new AbortController();
    request.current = task;
    setText('');
    pending(prompt);
    inform('');
    setMenu(false);
    setMiss('');
    try {
      const res = await fetch('/api/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: task.signal,
        body: JSON.stringify({
          prompt,
          recipe: current,
          data: latest ? chat.read(latest.id) : undefined,
        }),
      });
      const json = await res.json();
      if (task.signal.aborted) return;
      if (!res.ok)
        throw Error(
          json.reason === 'quota'
            ? 'API credit unavailable'
            : res.status === 429
              ? 'Request limit reached'
              : 'Luna unavailable',
        );
      let plan;
      try {
        plan = compose(json, current, latest ? chat.read(latest.id) : undefined);
      } catch {
        focusTurn.current = true;
        setMiss(prompt);
        inform('Luna returned an invalid combination. Try describing how the parts should interact.');
        return;
      }
      if (typeof plan === 'string') {
        focusTurn.current = true;
        setMiss(prompt);
        inform(plan);
      } else send(prompt, latest, plan, 'luna');
    } catch (e) {
      if (task.signal.aborted) return;
      const reason =
        e instanceof Error &&
        ['API credit unavailable', 'Request limit reached'].includes(e.message)
          ? e.message
          : 'Luna unavailable';
      send(prompt);
      inform(reason + '. Used local matching.');
    } finally {
      if (request.current === task) cancel();
    }
  }
  const [miss, setMiss] = useState('');
  const [previous, setPrevious] = useState<Turn[]>([]);
  const dialog = useRef<HTMLDialogElement>(null),
    composer = useRef<HTMLTextAreaElement>(null);
  const latest = turns.at(-1);
  const active = latest?.kind;
  const current = latest?.versions[latest.index].recipe;
  const slash = text.startsWith('/');
  const options = prompts.filter(
    (o) =>
      !slash ||
      o.kind.startsWith(text.slice(1).toLowerCase()) ||
      o.label.toLowerCase().includes(text.slice(1).toLowerCase()),
  );
  const scroll = useRef<HTMLDivElement>(null);
  const focusTurn = useRef(false);
  useLayoutEffect(() => {
    if (!focusTurn.current) return;
    const el = scroll.current!;
    const last = el.querySelector<HTMLElement>('article:last-of-type');
    focusTurn.current = false;
    function reveal() {
      if (miss) {
        el.scrollTop = el.scrollHeight;
        return;
      }
      if (!last) return;
      const top = last.offsetTop;
      el.scrollTo({
        top: top - 12,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
    const scrollFrame = requestAnimationFrame(reveal);
    if (!last || miss) return () => cancelAnimationFrame(scrollFrame);
    // Keep newly requested font samples or playback controls in view.
    const block = last?.querySelector('.answer');
    const bringIntoView = () => {
      if (block?.querySelector('.mix')) return;
      const sampler = block?.querySelector('.sampler, .playback');
      if (sampler && sampler.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom) {
        sampler.scrollIntoView({
          block: 'end',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    };
    // A2UI mounts children after the host. Keep the new turn in view while it settles.
    const observer = new ResizeObserver(() => {
      if (block?.querySelector('.sampler, .playback')) bringIntoView();
      else if (el.scrollTop < last.offsetTop - 13) reveal();
    });
    observer.observe(block || last);
    function settle() {
      if (!last || miss || block?.querySelector('.sampler, .playback')) return;
      if (last.getBoundingClientRect().top > el.getBoundingClientRect().top + 60) reveal();
    }
    const settleTimer = setTimeout(settle, 520);
    const stop = () => clearTimeout(settleTimer);
    el.addEventListener('wheel', stop, { once: true });
    el.addEventListener('touchstart', stop, { once: true });
    const timer = setTimeout(() => observer.disconnect(), 820);
    return () => {
      cancelAnimationFrame(scrollFrame);
      el.removeEventListener('wheel', stop);
      el.removeEventListener('touchstart', stop);
      stop();
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [turns, miss]);
  useLayoutEffect(() => {
    const el = composer.current!;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }, [text]);
  useEffect(() => {
    function dismiss(e: Event) {
      if (!(e.target as Element).closest('.composer')) setMenu(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  function send(input: string, source = latest, plan?: Composition, buildSource: BuildSource = 'local') {
    cancel();
    inform('');
    const prompt = input.trim();
    if (!prompt) return;
    setText('');
    setMenu(false);
    select(0);
    if (source && /^(undo|go back|redo|previous version|next version)$/i.test(prompt)) {
      const index = source.index + (/redo|next/i.test(prompt) ? 1 : -1);
      if (source.versions[index]) {
        change(source, index);
        return;
      }
    }
    const live = source ? chat.read(source.id) : undefined;
    const result = plan ?? local(prompt,source?.versions[source.index].recipe,live);
    focusTurn.current = true;
    if (!result) {
      setMiss(prompt);
      if (prompt === miss && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
      return;
    }
    setMiss('');
    const { kind, data, reply } = result;
    const recipe = result.recipe ?? preset(kind,data);
    const version = { prompt, data, reply, recipe, source: buildSource };
    if (source && result.edit && source === latest) {
      const versions = source.versions.slice(0, source.index + 1);
      versions[source.index] = { ...versions[source.index], data: live! };
      chat.update(source.id, data, recipe);
      setTurns([
        ...turns.slice(0, -1),
        { ...source, kind, index: versions.length, versions: [...versions, version] },
      ]);
    } else {
      const id = chat.create(recipe, data);
      setTurns([...turns, { kind, id, index: 0, versions: [version] }]);
    }
  }
  action.current = (name, id) => {
    const source = turns.find((v) => v.id === id);
    if (!source) return;
    const data = chat.read(id);
    const recipe = source.versions[source.index].recipe;
    if (name === 'toggleFonts') {
      const prompt = data.fonts ? 'Hide fonts' : 'Show me fonts';
      const result = local(prompt,recipe,data,'poster');
      if (!result?.recipe) return;
      if (source === latest) send(prompt,source,result);
      else {
        chat.update(id,result.data,result.recipe);
        const versions = source.versions.slice();
        versions[source.index] = {...versions[source.index],data:result.data,recipe:result.recipe};
        setTurns(turns.map(t => t === source ? {...t,versions} : t));
      }
      return;
    }
    const winner = name === 'planWinner';
    const prompt = winner ? 'Plan a day in ' + ranked(data)[0].city : 'Make a poster for this trip';
    send(prompt,source,interpret(prompt,winner ? 'trip' : 'day',data));
  };
  function change(t: Turn, to: number) {
    cancel();
    inform('');
    const versions = t.versions.slice();
    versions[t.index] = { ...versions[t.index], data: chat.read(t.id) };
    const recipe = versions[to].recipe;
    chat.update(t.id, versions[to].data,recipe);
    setTurns(turns.map((v) => (t === v ? { ...v, kind:family(recipe.parts[0]), versions, index: to } : v)));
    setMiss('');
  }
  function clear() {
    cancel();
    inform('');
    if (turns.length) {
      turns.forEach((t) => chat.finish(t.id));
      setPrevious(turns);
    }
    setTurns([]);
    setText('');
    setMenu(false);
    setMiss('');
    composer.current?.focus();
  }
  const follow = current && families(current).length > 1
    ? families(current).map(k => suggestions[k][0])
    : active
    ? suggestions[active].map((s, i) =>
        active === 'poster' && i === 2 && latest.versions[latest.index].data.motion
          ? 'Make it still'
          : latest.index && latest.versions[latest.index].prompt === s
            ? {
                timer: ['Add 10 minutes', 'Set a 20 minute timer', 'Pause timer'],
                wheel: ['Spin again', 'Add dessert', 'Spin again'],
                poster: ['Make it pink', 'Try bloom', 'Go minimal'],
                trip: ['Balance them', 'More nature', 'Balance them'],
                day: ['Start earlier', 'More time for coffee', 'More culture'],
              }[active][i]
            : s,
      )
    : [];
  function example(kind: Kind) {
    if (active === 'trip' && kind === 'day')
      return 'Plan a day in ' + ranked(chat.read(latest!.id))[0].city;
    if (active === 'day' && kind === 'poster') return 'Make a poster for this trip';
    return examples[kind];
  }
  const [trace, setTrace] = useState('');
  const [state, setState] = useState('');
  function surprise() {
    if (model) return void submit('Invent a playful new challenge using two or three different tools that affect each other. Surprise me.');
    const ideas = [
      'A retro pink poster called Night Swim',
      'Pick between pizza, sushi, dumplings or tacos',
      'A 7 minute stretch timer',
      'Plan my day in Milwaukee',
      'Pick a getaway for nature',
      'An animated wave poster called Blue Moon',
      'Show fonts for Space Rodeo',
    ];
    const pool = ideas.filter((x) => interpret(x)?.kind !== active);
    send(pool[Math.floor(Math.random() * pool.length)]);
  }
  function inspect() {
    setTrace(
      JSON.stringify(
        chat.messages.filter((m) => turns.some((t) => t.id === m.id)).map((m) => m.payload),
        null,
        2,
      ),
    );
    setState(
      JSON.stringify(Object.fromEntries(turns.map((t) => [t.id, {...chat.read(t.id), recipe:t.versions[t.index].recipe}])), null, 2),
    );
    dialog.current?.showModal();
  }
  return (
    <>
      <header className="chat-header">
        <div className="brand">
          <Mark />
          <strong>
            Say <span>/</span> Play
          </strong>
          <span className="brand-caption">Generative chat</span>
        </div>
        <nav className="settings" aria-label="Display and help">
          <Typeface />
          <button onClick={inspect} aria-label="How it works" title="See A2UI messages">
            <CodeXml size={19} />
          </button>
          <button className="new-chat" onClick={clear} aria-label="New chat" title="New chat">
            <Plus size={17} /><span>New chat</span>
          </button>
        </nav>
      </header>
      <main ref={scroll} aria-label="Conversation">
        <div className={'thread' + (turns.length <= 1 ? ' single' : '')}>
          {!!turns.length && <div className="thread-label"><span>Conversation</span><i /><span>Interactive canvas</span></div>}
          {!turns.length && !waiting && !miss && (
            <div className="empty">
              <Mark />
              <h1>
                What should we make?
              </h1>
              <p>Describe an idea, and watch it turn into something you can play with.</p>
              {prompts.map(({ kind, Icon }) => (
                <button key={kind} onClick={() => send(example(kind))}>
                  <Icon size={18} />
                  {examples[kind]}
                  <ArrowUpRight size={17} />
                </button>
              ))}
              {!!previous.length && (
                <button
                  onClick={() => {
                    focusTurn.current = true;
                    setTurns(previous);
                    setMiss('');
                  }}
                >
                  <RotateCcw size={16} />
                  Restore last chat
                </button>
              )}
            </div>
          )}
          {turns.map((t) => {
            const v = t.versions[t.index];
            return (
              <article key={t.id}>
                <div key={v.prompt} className="ask">{v.prompt}</div>
                <Bubble turn={t} chat={chat} replay={replay[t.id] || 0} />
                <div className="answer">
                  <div className="canvas-heading">
                    <span className="canvas-icon"><Layers3 size={16} /></span>
                    <h1>{v.recipe.name || headings[t.kind]}</h1>
                    <span className="canvas-badge">Interactive</span>
                  </div>
                  <A2uiSurface key={replay[t.id] || 0} surface={chat.processor.getSurface(t.id)!} />
                  <div className="below">
                    {t.versions.length > 1 && (
                      <div className="versions">
                        <button
                          disabled={!t.index}
                          aria-label="Previous version"
                          onClick={() => change(t, t.index - 1)}
                        >
                          <ChevronLeft />
                        </button>
                        {t.index + 1} / {t.versions.length}
                        <button
                          disabled={t.index === t.versions.length - 1}
                          aria-label="Next version"
                          onClick={() => change(t, t.index + 1)}
                        >
                          <ChevronRight />
                        </button>
                      </div>
                    )}
                    {t === latest && !miss && (
                      <div className="follow">
                        <CornerDownRight size={15} />
                        {follow.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              if (s === 'Add an option') {
                                const entry = scroll.current?.querySelector<HTMLInputElement>(
                                  'article:last-of-type .picking input',
                                );
                                if (entry) {
                                  entry.focus();
                                  return;
                                }
                                setText('Add ');
                                composer.current?.focus();
                                return;
                              }
                              void submit(s);
                            }}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                    {t === latest && !t.index && !miss && (
                      <button
                        className="replay"
                        title="Replay build"
                        aria-label="Replay build"
                        onClick={() => {
                          chat.replay(t.id);
                          rebuild((v) => ({ ...v, [t.id]: (v[t.id] || 0) + 1 }));
                        }}
                      >
                        <RotateCcw size={13} />
                        <span>Replay build</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {waiting && (
            <div className="pending">
              <div className="ask">{waiting}</div>
              <div role="status" className="assistant-turn">
                <Mark />
                <div className="assistant-copy">
                  <div className="assistant-name">Luna</div>
                  <div className="build-status">Finding the right components<i /><i /><i /></div>
                </div>
              </div>
            </div>
          )}
          {miss && (
            <div className="miss">
              <div className="ask">{miss}</div>
              <div className="assistant-turn">
                <Mark />
                <div className="assistant-copy">
                  <div className="assistant-name">Say / Play</div>
                  <p className="assistant-text" role="status">
                    {notice && !notice.includes('local matching')
                      ? notice
                      : 'Try a poster, timer, choice wheel, day plan, or Midwest getaway.'}
                  </p>
                </div>
              </div>
              <div className="follow">
                {(active ? follow : Object.values(examples)).map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      if (s === 'Add an option') {
                        const entry = scroll.current?.querySelector<HTMLInputElement>(
                          'article:last-of-type .picking input',
                        );
                        if (entry) {
                          entry.focus();
                          return;
                        }
                        setText('Add ');
                        composer.current?.focus();
                        return;
                      }
                      void submit(s);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <footer>
        <div className="dock">
          <nav aria-label="Example prompts" className="examples chat-examples">
            {prompts.map(({ kind, Icon, label, short }) => (
              <button key={kind} aria-label={label} title={label} onClick={() => send(example(kind))} disabled={!!waiting}>
                <Icon size={16} />
                <span>{short}</span>
              </button>
            ))}
            <button className="surprise" aria-label="Surprise me" onClick={surprise} disabled={!!waiting}>
              <Dices size={16} /><span>Surprise me</span>
            </button>
          </nav>
          <div className="composer" onKeyDown={(e) => {
            if (menu && e.key === 'Escape') {
              setMenu(false);
              composer.current?.focus();
            }
          }}>
            {menu && (
              <div className="menu" id="prompt-menu">
                {options.map(({ kind, Icon, label }, i) => (
                  <button
                    key={kind}
                    className={i === selection ? 'selected' : ''}
                    onMouseEnter={() => select(i)}
                    onClick={() => send(example(kind))}
                  >
                    <Icon size={17} />
                    {label}
                    <small>/{kind}</small>
                  </button>
                ))}
                {!options.length && <p>Try /poster, /trip, /day, /timer or /wheel</p>}
              </div>
            )}
            <button
              className="add"
              title="Example prompts"
              aria-label="Example prompts"
              disabled={!!waiting}
              aria-expanded={menu}
              aria-controls={menu ? 'prompt-menu' : undefined}
              onClick={() => {
                setMenu(!menu);
                select(0);
                composer.current?.focus();
              }}
            >
              {menu ? <X /> : <Plus />}
            </button>
            <textarea
              ref={composer}
              rows={1}
              maxLength={400}
              placeholder={active ? 'Ask for a change or make something new…' : 'Describe something you’d like to make…'}
              aria-label="Message"
              value={text}
              readOnly={!!waiting}
              onChange={(e) => {
                setText(e.target.value);
                setMenu(e.target.value.startsWith('/'));
                select(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setMenu(false);
                  return;
                }
                if (menu && options.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
                  e.preventDefault();
                  select(
                    (selection + options.length + (e.key === 'ArrowDown' ? 1 : -1)) %
                      options.length,
                  );
                  return;
                }
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void submit();
                }
              }}
            />
            {available ? (
              <button
                title="Switch between local rules and GPT-6 Luna for typed messages"
                aria-label="Use GPT-6 Luna"
                aria-pressed={model}
                className="model-toggle"
                disabled={!!waiting}
                onClick={() => {
                  cancel();
                  inform('');
                  setModelMode(!model);
                }}
              >
                <Sparkles size={16} />
                <span>{model ? 'Luna on' : 'Luna'}</span>
              </button>
            ) : null}
            {waiting ? (
              <button className="send" aria-label="Cancel" title="Stop Luna" onClick={() => {
                cancel();
                setText(waiting);
                composer.current?.focus();
              }}>
                <Square size={16} fill="currentColor" />
              </button>
            ) : (
              <button className="send" disabled={!text.trim()} onClick={() => void submit()} aria-label="Send">
                <ArrowUp size={21} />
              </button>
            )}
          </div>
          <div className="note" role="status">
            {notice.includes('local matching') ? notice : model
              ? 'Luna is on. Typed prompts and Surprise use OpenAI.'
              : 'Local mode · Examples run in your browser.'}
          </div>
        </div>
      </footer>
      <dialog
        ref={dialog}
        aria-label="How it works"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="explain">
          <button aria-label="Close" className="close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          <h2>How it works</h2>
          <p>
            The local demo recognizes posters, timers, choice wheels, itineraries and getaways. The
            trip scores and schedules are examples.
          </p>
          <p>
            A2UI draws the preview first, then adds its controls with a second message. Both steps
            run locally. Drag a control to change its data. A follow-up prompt can update the same
            card. Use the arrows below it to revisit earlier versions.
          </p>
          {available && (
            <p>
              With GPT-6 Luna on, typed prompts and Surprise me send your request and the current
              card to OpenAI through the Say / Play server. API usage is billed separately. Try
              “Spin for a band name and put the winner on a gig poster.” Each spin updates
              the headline locally.
            </p>
          )}
          <h3>Play a saved Luna mix</h3>
          <div className="follow">
            {saved.map(({id, prompt, plan}) => (
              <button key={id} onClick={() => {
                const result = compose(plan);
                if (typeof result === 'string') return;
                dialog.current?.close();
                send(prompt, latest, result, 'example');
              }}>{plan.name}</button>
            ))}
          </div>
          <p>These examples run locally. Open Current card data to see each mix’s parts and connections.</p>
          <h3>Try a sequence</h3>
          <p>
            “Pick a getaway” → “Prioritize nature” → “Plan my day” → “An extra hour outside” → “Make
            a trip poster” → “Make it green” → “Animate it”
          </p>
          <details>
            <summary>Current card data</summary>
            <pre>{state}</pre>
          </details>
          <details>
            <summary>A2UI messages</summary>
            <pre>{trace}</pre>
          </details>
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
