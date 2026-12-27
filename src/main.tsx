import { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { A2uiSurface } from '@a2ui/react';
import {
  ArrowUp,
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
import { Chat } from './surfaces';
import { examples, interpret, ranked, type Kind, type Data } from './model';
import '@fontsource-variable/dm-sans';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/anton/latin.css';
import './style.css';

type Version = { prompt: string; reply: string; data: Data };
type Turn = { id: string; kind: Kind; versions: Version[]; index: number };
const prompts = [
  { kind: 'poster', label: 'Make a poster', Icon: ScanLine },
  { kind: 'day', label: 'Plan my day', Icon: Clock3 },
  { kind: 'trip', label: 'Pick a getaway', Icon: Map },
] as const;
const suggestions = {
  poster: ['Make it blue', 'Try a wave', 'Animate it'],
  day: ['Start at 11 am', 'Another hour outside', 'More time for dinner'],
  trip: ['Put nature first', 'Keep it cheap', 'More culture'],
};
function Mark() {
  return <img src="/mark.svg" alt="" width="26" height="26" />;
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
      el.scrollTop = top - 12;
    }
    reveal();
    if (!last) return;
    // A2UI mounts children after the host. Keep the new turn in view while it settles.
    const observer = new ResizeObserver(reveal);
    observer.observe(last);
    const timer = setTimeout(() => observer.disconnect(), 500);
    return () => {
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
  function send(input: string, source = latest) {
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
    const result = interpret(prompt, source?.kind, live);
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
    send(
      name === 'planWinner'
        ? 'Plan a day in ' + ranked(chat.read(id))[0].city
        : 'Make a poster for this trip',
      source,
    );
  };
  function change(t: Turn, to: number) {
    const versions = t.versions.slice();
    versions[t.index] = { ...versions[t.index], data: chat.read(t.id) };
    chat.update(t.id, versions[to].data);
    setTurns(turns.map((v) => (t === v ? { ...v, versions, index: to } : v)));
    setMiss('');
  }
  function clear() {
    if (turns.length) setPrevious(turns);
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
          <strong>Say <span>/</span> Play</strong>
        </div>
        <nav>
          <button onClick={inspect} title="See A2UI messages">
            <CodeXml size={18} />
            How it works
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
              <h1>Type a thought.<br />Get something you can touch.</h1>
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
                <div className="ask">{v.prompt}</div>
                <div className="reply">
                  <Mark />
                  <span aria-live="polite">{v.reply}</span>
                </div>
                <div className="answer">
                  <A2uiSurface surface={chat.processor.getSurface(t.id)!} />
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
                        {follow.map((s) => (
                          <button key={s} onClick={() => send(s)}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {miss && (
            <div className="miss">
              <div className="ask">{miss}</div>
              <div className="reply">
                <Mark />I can mix posters, plan a day or compare Chicago, Marquette and Milwaukee.
                Try one of these.
              </div>
              <div className="follow">
                {(active ? follow : Object.values(examples)).map((s) => (
                  <button key={s} onClick={() => send(s)}>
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
                {!options.length && <p>Try /poster, /trip or /day</p>}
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
                  send(menu && options[selection] ? example(options[selection].kind) : text);
                }
              }}
            />
            <button
              className="send"
              disabled={!text.trim()}
              onClick={() =>
                send(menu && options[selection] ? example(options[selection].kind) : text)
              }
              aria-label="Send"
            >
              <ArrowUp />
            </button>
          </div>
          <div className="note">
            Local demo <span>·</span> Rule-based prompts <span>·</span> Powered by A2UI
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
            This demo matches your words to three intents locally. There’s no language model, and
            the trip scores and schedules are examples.
          </p>
          <p>
            The A2UI renderer reads JSON to assemble each card from a React catalog. Drag a control
            to change its data. A follow-up prompt can update the same card. Use the arrows below it
            to revisit earlier versions.
          </p>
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
