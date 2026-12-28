import React, {useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import CodeBlock from '@theme/CodeBlock';
import {useHistory, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import CollapsibleCode from '../CollapsibleCode';
import load from './load';
import {cards, literal, names, parts, runs, start} from './sql.mjs';
import recorded from './recorded.json';

// Playground runs ant itself, compiled to WebAssembly by tools/playground, and shows
// what the Go code on the left sends to each database. It starts from recorded.json,
// so the SQL is in the page's HTML, and loads ant when a reader is about to change
// something. `only` shows one example, for a page that is about it. A page imports it
// itself: in MDXComponents.js, recorded.json would be a part of every page.

const {examples, models} = recorded;
const groups = Array.from(new Set(examples.map((e) => e.group))); // Babel's loose spread keeps a Set whole
const byID = Object.fromEntries(examples.map((e) => [e.id, e]));
const initial = Object.fromEntries(examples.map((e) => [e.id, start(e)]));

function Value({name, params, set, label}) {
  const number = name in params.ints;
  const value = number ? params.ints[name] : params.texts[name];
  const [draft, setDraft] = useState(String(value));

  const change = (event) => {
    const text = event.target.value;

    setDraft(text);

    if (!number) {
      set({texts: {...params.texts, [name]: text}});
    } else if (/^-?\d{1,9}$/.test(text)) {
      set({ints: {...params.ints, [name]: Number(text)}});
    }
  };

  const input = (
    <input
      className="playground__value"
      value={draft}
      style={{width: `calc(${Math.max(draft.length, 1)}ch + 0.6rem)`}}
      inputMode={number ? 'numeric' : 'text'}
      maxLength={number ? 10 : 40}
      spellCheck={false}
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      aria-label={`${name}, ${label}`}
      onChange={change}
      // Half a number is not sent, so it doesn't stay in the code either.
      onBlur={() => setDraft(String(value))}
    />
  );

  return number ? (
    input
  ) : (
    <span className="playground__string">
      &quot;{input}&quot;
    </span>
  );
}

function Code({example, params, set}) {
  let last;

  return (
    <div className="playground__code" role="group" aria-label="Go code">
      {example.lines.map((line, i) => {
        // Lines that go together share the first one's switch.
        const first = line.key && line.key !== last;

        last = line.key;

        const off = line.key && !params.on[line.key];
        const text = line.code.trim().replace(/«\w+:([^»]*)»/g, '$1');

        return (
          <div key={i} className={clsx('playground__line', off && 'playground__line--off')}>
            {first ? (
              <label className="playground__switch">
                <input
                  type="checkbox"
                  aria-label={`Keep the line ${text}`}
                  checked={params.on[line.key]}
                  onChange={(event) => set({on: {...params.on, [line.key]: event.target.checked}})}
                />
              </label>
            ) : (
              <span className="playground__switch" />
            )}
            <code>
              {parts(line.code).map((part, j) =>
                part.field ? (
                  <Value key={j} name={part.field} params={params} set={set} label={example.title} />
                ) : (
                  <span key={j} className={part.kind && `playground__go--${part.kind}`}>
                    {part.text}
                  </span>
                ),
              )}
              {line.code === '' && ' '}
            </code>
          </div>
        );
      })}
    </div>
  );
}

function Token({token}) {
  if ('arg' in token) {
    return (
      <span className="playground__arg" title={`Sent as ${token.text}`}>
        {literal(token.arg)}
      </span>
    );
  }

  return token.keyword ? <span className="playground__keyword">{token.text}</span> : token.text;
}

function Statement({list}) {
  const quiet = /^(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)$/.test(list[0]?.text);

  return (
    <pre className={clsx('playground__statement', quiet && 'playground__statement--quiet')}>
      {runs(list).map((run, i) => {
        const inside = run.tokens.map((token, j) => <Token key={j} token={token} />);

        return run.differs ? <mark key={i}>{inside}</mark> : <React.Fragment key={i}>{inside}</React.Fragment>;
      })}
    </pre>
  );
}

function Card({card}) {
  const n = card.sent.length;

  return (
    <article className="playground__card">
      <header>
        <strong>{names(card.names)}</strong>
        <span>
          {n} statement{n === 1 ? '' : 's'}
        </span>
      </header>
      {card.error && <p className="playground__error">{card.error}</p>}
      {!card.error && n === 0 && <p className="playground__none">Nothing to send.</p>}
      {card.sent.map((list, i) => (
        <Statement key={i} list={list} />
      ))}
    </article>
  );
}

export default function Playground({only}) {
  const links = useBrokenLinks();
  const {hash} = useLocation();
  const history = useHistory();
  const base = useBaseUrl('/ant-wasm/');
  const id = useId();
  const [current, setCurrent] = useState(only ?? examples[0].id);
  const [chosen, setChosen] = useState(initial);
  const [version, setVersion] = useState(0); // a new one resets what is typed
  const [run, setRun] = useState(null);
  const [state, setState] = useState('idle');
  const mounted = useRef(true);
  const example = byID[current];
  const params = chosen[current];

  if (!only) {
    examples.forEach((e) => links.collectAnchor(e.id));
  }

  const begin = useCallback(() => {
    setState((s) => (s === 'ready' ? s : 'loading'));

    const fail = () => {
      if (mounted.current) {
        setRun(null);
        setState('failed');
      }
    };

    load(base, fail).then((f) => {
      if (mounted.current) {
        setRun(() => f);
        setState('ready');
      }
    }, fail);
  }, [base]);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // The page of its own is opened to play, so ant loads at once there, unless the
  // reader asked to save data.
  useEffect(() => {
    if (!only && !navigator.connection?.saveData) {
      begin();
    }
  }, [only, begin]);

  // A link such as /playground#json opens its example.
  useEffect(() => {
    const asked = hash.slice(1);

    if (!only && byID[asked]) {
      setCurrent(asked);
    }
  }, [hash, only]);

  const changed = params !== initial[current];

  const [outputs, problem] = useMemo(() => {
    if (!changed) {
      return [recorded.start[current]];
    }

    if (!run) {
      return [null];
    }

    try {
      return [run(current, params)];
    } catch (err) {
      return [null, err.message];
    }
  }, [changed, run, current, params]);

  // What was shown last stays, dimmed, until ant answers.
  const last = useRef({});

  if (outputs) {
    last.current[current] = outputs;
  }

  const shown = outputs ?? last.current[current] ?? recorded.start[current];
  const list = useMemo(() => cards(shown), [shown]);

  const set = (change) => {
    if (!run && state !== 'loading') {
      begin();
    }

    setChosen((c) => ({...c, [current]: {...c[current], ...change}}));
  };

  const reset = () => {
    setChosen((c) => ({...c, [current]: initial[current]}));
    setVersion((v) => v + 1);
  };

  const wake = state === 'idle' ? begin : undefined;

  let status = null;

  if (problem) {
    status = `ant could not run this: ${problem}`;
  } else if (state === 'failed') {
    status = (
      <>
        ant did not load, so the SQL is the example&apos;s own.{' '}
        <button type="button" onClick={begin}>
          Try again
        </button>
      </>
    );
  } else if (!outputs) {
    status = 'Starting ant (3.6 MB)…';
  }

  return (
    <section
      className={clsx('playground', only && 'playground--one')}
      aria-label="ant playground"
      onPointerEnter={wake}
      onFocus={wake}>
      {!only && (
        <nav className="playground__nav" aria-label="Examples">
          {groups.map((group) => (
            <div key={group}>
              <span>{group}</span>
              {examples
                .filter((e) => e.group === group)
                .map((e) => (
                  <button
                    key={e.id}
                    id={e.id}
                    type="button"
                    aria-pressed={e.id === current}
                    onClick={() => {
                      setCurrent(e.id);
                      history.replace({hash: e.id});
                    }}>
                    {e.title}
                  </button>
                ))}
            </div>
          ))}
        </nav>
      )}

      <div className="playground__panes">
        <div className="playground__left">
          <div className="playground__lead">
            {!only && <h2 id={`${id}-title`}>{example.title}</h2>}
            <p>{example.note}</p>
          </div>
          <div className="playground__file">
            <div className="playground__bar">
              <span>Go</span>
              <span className="playground__hint">switch a line, or change a value</span>
              {changed && (
                <button type="button" onClick={reset}>
                  Reset
                </button>
              )}
            </div>
            <Code key={`${current}-${version}`} example={example} params={params} set={set} />
          </div>
          {!only && (
            <CollapsibleCode title="The models" note="User, Post, Tag">
              <CodeBlock language="go">{models}</CodeBlock>
            </CollapsibleCode>
          )}
        </div>

        <div className="playground__right">
          <p className="playground__status" role="status">
            {status ?? (
              <>
                What differs from PostgreSQL is <mark>marked</mark>. Values are shown where their placeholders are.
              </>
            )}
          </p>
          <div className={clsx('playground__cards', !outputs && 'playground__cards--old')}>
            {list.map((card) => (
              <Card key={card.names.join()} card={card} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
