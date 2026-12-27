import { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { A2uiSurface } from '@a2ui/react';
import {
  ArrowUp,
  Timer,
  Disc3,
  Dices,
  SquarePen,
  CodeXml,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Clock3,
  Map,
  ScanLine,
  CornerDownRight,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { Typeface } from './type';
import { compose } from './plan';
import { Chat } from './surfaces';
import { examples, interpret, ranked, type Kind, type Data, type Result } from './model';
import '@fontsource-variable/dm-sans';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/anton/latin.css';
import './style.css';
import './motion.css';

type Version = { prompt: string; reply: string; data: Data };
type Turn = { id: string; kind: Kind; versions: Version[]; index: number };
const prompts = [
  { kind: 'poster', label: 'Make a poster', Icon: ScanLine },
  { kind: 'day', label: 'Plan my day', Icon: Clock3 },
  { kind: 'trip', label: 'Pick a getaway', Icon: Map },
  { kind: 'timer', label: 'Focus timer', Icon: Timer },
  { kind: 'wheel', label: 'Spin a wheel', Icon: Disc3 },
] as const;
const suggestions = {
  timer: ['Add 5 minutes', 'Reset timer', 'Start timer'],
  wheel: ['Spin again', 'Add an option', 'Reset wheel'],
  poster: ['Make it blue', 'Try a wave', 'Animate it'],
  day: ['Start at 11 am', 'Another hour outside', 'More time for dinner'],
  trip: ['Put nature first', 'Keep it cheap', 'More culture'],
};
function Mark() {
  return <img src="/mark.svg" alt="" width="26" height="26" />;
}

const builds = {
  poster: ['Drawing the artwork', 'Adding mixer controls'],
  timer: ['Drawing the dial', 'Connecting the countdown'],
  wheel: ['Placing your choices', 'Connecting the wheel'],
  trip: ['Mapping your priorities', 'Ranking the cities'],
  day: ['Laying out the timeline', 'Fitting the stops'],
};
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
  return (
    <div className={'reply' + (building ? ' building' : '')}>
      <Mark />
      <div className="words" aria-live="polite">
        <span
          key={v.prompt}
          className="tip"
          style={{ visibility: building ? 'hidden' : 'visible' }}
        >
          {v.reply}
        </span>
        {building && (
          <span key={step} className="build-status">
            {builds[t.kind][step]}
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
    </div>
  );
}
function App() {
  const action = useRef((_: string, __: string) => {});
  const [chat] = useState(() => new Chat((e) => action.current(e.name, e.surfaceId)));
  const [turns, setTurns] = useState<Turn[]>(() => {
    const v = interpret(examples.poster)!;
    const id = chat.create('poster', v.data);
    return [
      {
        id,
        kind: 'poster',
        index: 0,
        versions: [{ prompt: examples.poster, reply: v.reply, data: v.data }],
      },
    ];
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
  async function submit() {
    if (menu && options[selection]) return send(example(options[selection].kind));
    const prompt = text.trim();
    if (!prompt) return;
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
          kind: active,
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
      const plan = compose(json, active, latest ? chat.read(latest.id) : undefined);
      if (typeof plan === 'string') {
        focusTurn.current = true;
        setMiss(prompt);
        inform(plan);
      } else send(prompt, latest, plan);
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
    if (!last) return () => cancelAnimationFrame(scrollFrame);
    // Keep the newly requested font samples in view on small screens.
    const block = last?.querySelector('.answer');
    const bringIntoView = () => {
      const sampler = block?.querySelector('.sampler');
      if (sampler && sampler.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom) {
        sampler.scrollIntoView({
          block: 'end',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    };
    // A2UI mounts children after the host. Keep the new turn in view while it settles.
    const observer = new ResizeObserver(() => {
      if (block?.querySelector('.sampler')) bringIntoView();
      else if (el.scrollHeight < last.offsetTop + el.clientHeight - 12) reveal();
    });
    observer.observe(block || last);
    function settle() {
      if (!last || miss || block?.querySelector('.sampler')) return;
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
  function send(input: string, source = latest, plan?: Result) {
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
    const result = plan ?? interpret(prompt, source?.kind, live);
    focusTurn.current = true;
    if (!result) {
      setMiss(prompt);
      if (prompt === miss && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
      return;
    }
    setMiss('');
    const { kind, data, reply } = result;
    const version = { prompt, data, reply };
    if (source && result.edit && source === latest) {
      const versions = source.versions.slice(0, source.index + 1);
      versions[source.index] = { ...versions[source.index], data: live! };
      chat.update(source.id, data);
      setTurns([
        ...turns.slice(0, -1),
        { ...source, index: versions.length, versions: [...versions, version] },
      ]);
    } else {
      const id = chat.create(kind, data);
      setTurns([...turns, { kind, id, index: 0, versions: [version] }]);
    }
  }
  action.current = (name, id) => {
    const source = turns.find((v) => v.id === id);
    if (!source) return;
    if (name === 'toggleFonts') {
      if (source === latest) send(chat.read(id).fonts ? 'Hide fonts' : 'Show me fonts', source);
      else {
        const data = chat.read(id);
        chat.update(id, { ...data, fonts: 1 - Number(data.fonts) });
      }
      return;
    }
    send(
      name === 'planWinner'
        ? 'Plan a day in ' + ranked(chat.read(id))[0].city
        : 'Make a poster for this trip',
      source,
    );
  };
  function change(t: Turn, to: number) {
    cancel();
    inform('');
    const versions = t.versions.slice();
    versions[t.index] = { ...versions[t.index], data: chat.read(t.id) };
    chat.update(t.id, versions[to].data);
    setTurns(turns.map((v) => (t === v ? { ...v, versions, index: to } : v)));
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
  const follow = active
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
  function inspect() {
    setTrace(
      JSON.stringify(
        chat.messages.filter((m) => turns.some((t) => t.id === m.id)).map((m) => m.payload),
        null,
        2,
      ),
    );
    setState(
      JSON.stringify(Object.fromEntries(turns.map((t) => [t.id, chat.read(t.id)])), null, 2),
    );
    dialog.current?.showModal();
  }
  return (
    <>
      <header>
        <div className="brand">
          <Mark />
          <strong>
            Say <span>/</span> Play
          </strong>
        </div>
        <nav>
          <Typeface />
          <button onClick={inspect} aria-label="How it works" title="See A2UI messages">
            <CodeXml size={18} />
            <span>How it works</span>
          </button>
          <button onClick={clear} aria-label="New chat" title="New chat">
            <SquarePen size={18} />
            <span>New chat</span>
          </button>
        </nav>
      </header>
      <main ref={scroll}>
        <div className={'thread' + (turns.length <= 1 ? ' single' : '')}>
          {!turns.length && (
            <div className="empty">
              <Mark />
              <h1>
                Type a thought.
                <br />
                Get something you can touch.
              </h1>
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
                <div key={v.prompt} className="ask">
                  {v.prompt}
                </div>
                <Bubble turn={t} chat={chat} replay={replay[t.id] || 0} />
                <div className="answer">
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
                              send(s);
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
                          chat.replay(t.id, t.kind);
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
              <div role="status" className="reply building">
                <Mark />
                Luna is planning your card…
                <button
                  onClick={() => {
                    cancel();
                    setText(waiting);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {miss && (
            <div className="miss">
              <div className="ask">{miss}</div>
              <div className="reply">
                <Mark />
                {notice && !notice.includes('local matching')
                  ? notice
                  : 'Try a poster, timer, choice wheel or Midwest getaway.'}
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
                      send(s);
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
          {latest && (
            <div className="examples">
              <button
                className="surprise"
                onClick={() => {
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
                }}
              >
                <Dices size={16} />
                Surprise me
              </button>
              {prompts
                .filter((o) => o.kind !== active)
                .map(({ kind, Icon, label }) => (
                  <button key={kind} onClick={() => send(example(kind))}>
                    <Icon size={16} />
                    {label}
                    <ArrowUpRight size={14} />
                  </button>
                ))}
            </div>
          )}
          <div className="composer">
            {menu && (
              <div className="menu">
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
              aria-expanded={menu}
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
              placeholder={active ? 'Ask for a change…' : 'Try / for ideas…'}
              aria-label="Message"
              value={text}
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
            <button
              className="send"
              disabled={!text.trim()}
              onClick={() => void submit()}
              aria-label="Send"
            >
              <ArrowUp />
            </button>
          </div>
          <div className="note">
            {available ? (
              <button
                title="Switch between local rules and GPT-6 Luna for typed messages"
                aria-label="Use GPT-6 Luna"
                aria-pressed={model}
                className="model-toggle"
                onClick={() => {
                  cancel();
                  inform('');
                  setModelMode(!model);
                }}
              >
                <i />
                {model ? 'GPT-6 Luna on' : 'Enable GPT-6 Luna'}
              </button>
            ) : (
              'Local demo'
            )}
            <span>·</span>{' '}
            {notice.includes('local matching')
              ? notice
              : model
                ? 'Typed prompts use OpenAI'
                : 'Local rules'}{' '}
            <span>·</span> A2UI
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
              Enable GPT-6 Luna below the composer to send typed requests and the current card data
              to OpenAI through your local server. API usage is billed separately. Examples and
              direct controls stay local.
            </p>
          )}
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
