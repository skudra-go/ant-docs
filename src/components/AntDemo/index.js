import React, {useCallback, useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Highlight} from 'prism-react-renderer';
import antPrism from '@site/src/theme/prism-ant';
import {frame, scenarios} from './scenarios.mjs';

// How long autoplay rests on a step. The longest variant has five steps, so it is
// over in under four seconds.
const pace = 850;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// underline wraps the part of a line that the compiler complains about.
function underline(line, under, getTokenProps) {
  const text = line.map((token) => token.content).join('');
  const from = text.indexOf(under);
  const to = from + under.length;
  let offset = 0;

  return line.flatMap((token, i) => {
    const start = offset;
    const cuts = [from - start, to - start].map((n) => Math.min(Math.max(n, 0), token.content.length));
    const pieces = [
      token.content.slice(0, cuts[0]),
      token.content.slice(cuts[0], cuts[1]),
      token.content.slice(cuts[1]),
    ];

    offset += token.content.length;

    return pieces.map((content, j) => {
      const {key: _key, className, ...rest} = getTokenProps({token: {...token, content}});

      return content && <span key={`${i}-${j}`} className={clsx(className, j === 1 && 'demo__squiggle')} {...rest} />;
    });
  });
}

// useFollow keeps the current item of a row that scrolls sideways in view.
function useFollow(selector, change) {
  const box = useRef(null);

  useEffect(() => {
    const item = box.current.querySelector(selector);

    if (item) {
      box.current.scrollLeft = item.offsetLeft - (box.current.clientWidth - item.offsetWidth) / 2;
    }
  }, [selector, change]);

  return box;
}

function Editor({path, source, shown}) {
  const box = useRef(null);
  const marks = path === shown.file ? shown : {};
  const language = path.endsWith('.sql') ? 'sql' : 'go';
  const has = (list, text) => list?.some((part) => text.includes(part));

  // Keep the marked lines in view by scrolling the editor, never the page.
  useEffect(() => {
    const line = box.current?.querySelector('.is-error, .is-added, .is-spot');

    if (box.current) {
      box.current.scrollTop = line ? Math.max(0, line.offsetTop - box.current.clientHeight / 3) : 0;
    }
  }, [path, shown]);

  return (
    <div className="demo__editor" ref={box} tabIndex={0} role="region" aria-label={`${path}, read-only`}>
      <Highlight code={source.trimEnd()} language={language} theme={antPrism}>
        {({tokens, getTokenProps}) => (
          <pre>
            <code>
              {tokens.map((line, i) => {
                const text = line.map((token) => token.content).join('');
                const error = marks.error && text.includes(marks.error.line) ? marks.error : null;

                return (
                  <React.Fragment key={i}>
                    <span
                      className={clsx(
                        'demo__line',
                        error && 'is-error',
                        has(marks.added, text) && 'is-added',
                        has(marks.warned, text) && 'is-warned',
                        has(marks.spot, text) && 'is-spot',
                      )}>
                      {error
                        ? underline(line, error.under, getTokenProps)
                        : line.map((token, j) => {
                            const {key: _key, ...rest} = getTokenProps({token});

                            return <span key={j} {...rest} />;
                          })}
                      {'\n'}
                    </span>
                    {error && <span className="demo__problem">{error.message}</span>}
                  </React.Fragment>
                );
              })}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
}

// Files lists the project as a tree, and on a phone as a row of pills.
function Files({files, badges, open, onOpen}) {
  const box = useFollow('[aria-current]', open);
  const rows = [];
  const seen = new Set();

  // Folders before the files beside them, as editors sort them.
  const paths = Object.keys(files).sort((a, b) => b.includes('/') - a.includes('/') || a.localeCompare(b));

  paths.forEach((path) => {
    const parts = path.split('/');
    const name = parts.pop();

    // One row for a whole run of folders, so a path stays readable.
    const folder = parts.join('/');

    if (folder && !seen.has(folder)) {
      seen.add(folder);
      rows.push(
        <li key={folder} className="demo__folder">
          {folder}/
        </li>,
      );
    }

    rows.push(
      <li key={path}>
        <button
          type="button"
          className={clsx('demo__file', folder && 'is-nested')}
          aria-current={path === open ? 'true' : undefined}
          title={path}
          onClick={() => onOpen(path)}>
          <span className="demo__file-name">{name}</span>
          {badges[path] && (
            <span className={clsx('demo__badge', `demo__badge--${badges[path].toLowerCase()}`)}>{badges[path]}</span>
          )}
        </button>
      </li>,
    );
  });

  return (
    <ul className="demo__files" ref={box} aria-label="Files">
      {rows}
    </ul>
  );
}

function Output({lines}) {
  const box = useRef(null);

  useEffect(() => {
    box.current.scrollTop = box.current.scrollHeight;
  }, [lines.length]);

  return (
    <div className="demo__output" ref={box} tabIndex={0} role="region" aria-label="Output">
      {lines.length === 0 && <span className="demo__idle">Nothing has run yet.</span>}
      {lines.map((line, i) => (
        <span key={i} className={clsx('demo__out', `demo__out--${line.kind}`)}>
          {line.text}
          {line.args && <span className="demo__args">{line.args}</span>}
        </span>
      ))}
    </div>
  );
}

function Schema({columns}) {
  return (
    <table className="demo__schema">
      <caption>Table users</caption>
      <tbody>
        {columns.map(([name, type, fresh]) => (
          <tr key={name} className={clsx(fresh && 'is-new')}>
            <th scope="row">{name}</th>
            <td>{type}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Count draws the statements as bars, so two and eleven are compared at a glance.
function Count({queries: [now, each]}) {
  const bars = (n) => Array.from({length: n}, (_, i) => <i key={i} aria-hidden="true" />);

  return (
    <dl className="demo__count">
      <div className="is-good">
        <dt>With Include</dt>
        <dd>
          {now} {now === 1 ? 'query' : 'queries'} <span>{bars(now)}</span>
        </dd>
      </div>
      <div className="is-bad">
        <dt>One per user</dt>
        <dd>
          {each} queries <span>{bars(each)}</span>
        </dd>
      </div>
    </dl>
  );
}

// AntDemo is a small editor that steps through real ant code and what it prints. It
// replays recorded output and runs no Go. `only` shows one scenario, for a page that
// is about it.
export default function AntDemo({only}) {
  const links = useBrokenLinks();
  const {hash} = useLocation();
  const root = useRef(null);
  const tabs = useRef({});
  const [current, setCurrent] = useState(only ?? scenarios[0].id);
  const scenario = scenarios.find((s) => s.id === current);
  const [variantID, setVariant] = useState(scenario.variants[0].id);
  const variant = scenario.variants.find((v) => v.id === variantID) ?? scenario.variants[0];
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [opened, setOpened] = useState(null);
  const touched = useRef(false);
  const end = variant.steps.length - 1;
  const trail = useFollow('.is-now', `${variant.id} ${step}`);

  if (!only) {
    scenarios.forEach((s) => links.collectAnchor(`demo-${s.id}`));
  }

  // show jumps to a step of a variant, and plays on from it when asked to.
  const show = useCallback((id, variantID, at, play) => {
    const steps = scenarios.find((s) => s.id === id).variants.find((v) => v.id === variantID).steps;
    const still = play && calm();

    touched.current = true;
    setCurrent(id);
    setVariant(variantID);
    setOpened(null);
    setStep(still ? steps.length - 1 : at);
    setPlaying(Boolean(play) && !still);
  }, []);

  const select = useCallback(
    (id) => show(id, scenarios.find((s) => s.id === id).variants[0].id, 0, true),
    [show],
  );

  useEffect(() => {
    if (!playing) {
      return undefined;
    }

    if (step >= end) {
      setPlaying(false);

      return undefined;
    }

    const timer = setTimeout(() => {
      setOpened(null);
      setStep(step + 1);
    }, pace);

    return () => clearTimeout(timer);
  }, [playing, step, end]);

  // A link such as /#demo-migrations opens its scenario.
  useEffect(() => {
    const id = hash.replace('#demo-', '');

    if (!only && hash.startsWith('#demo-') && scenarios.some((s) => s.id === id)) {
      select(id);
    }
  }, [hash, only, select]);

  // Play once when it is first seen, unless the reader got there first.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        observer.disconnect();

        if (!touched.current) {
          select(only ?? scenarios[0].id);
        }
      },
      {threshold: 0.45},
    );

    observer.observe(root.current);

    return () => observer.disconnect();
  }, [only, select]);

  const shown = React.useMemo(() => frame(scenario, variant, step), [scenario, variant, step]);
  const open = opened ?? shown.file;

  const onTabKey = (event) => {
    const at = scenarios.findIndex((s) => s.id === current);
    const to = {
      ArrowRight: (at + 1) % scenarios.length,
      ArrowLeft: (at + scenarios.length - 1) % scenarios.length,
      Home: 0,
      End: scenarios.length - 1,
    }[event.key];

    if (to === undefined) {
      return;
    }

    event.preventDefault();
    select(scenarios[to].id);
    tabs.current[scenarios[to].id].focus();
  };

  const act = (action) => {
    if (action.toggle) {
      const [off, on] = action.toggle;

      show(current, variant.id === on ? off : on, 0, true);
    } else {
      show(current, action.variant ?? variant.id, action.step ?? 0, action.play);
    }
  };

  const pressed = (action) => {
    if (action.toggle) {
      return variant.id === action.toggle[1];
    }

    if (action.variant) {
      return variant.id === action.variant;
    }

    return action.step === undefined ? undefined : step === action.step;
  };

  const panel = `demo-panel${only ? `-${only}` : ''}`;

  return (
    <section ref={root} className="demo" aria-label="ant, step by step">
      <div className="demo__bar">
        <span className="demo__dots" aria-hidden="true" />
        {only ? (
          <span className="demo__title">{scenario.title}</span>
        ) : (
          <div className="demo__tabs" role="tablist" aria-label="Scenario" onKeyDown={onTabKey}>
            {scenarios.map((s) => (
              <button
                key={s.id}
                id={`demo-${s.id}`}
                ref={(node) => {
                  tabs.current[s.id] = node;
                }}
                type="button"
                role="tab"
                aria-selected={s.id === current}
                aria-controls={panel}
                tabIndex={s.id === current ? 0 : -1}
                onClick={() => select(s.id)}>
                {s.tab}
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        id={panel}
        className="demo__panel"
        role={only ? undefined : 'tabpanel'}
        aria-labelledby={only ? undefined : `demo-${current}`}>
        <div className="demo__actions">
          {scenario.actions.map((action) => (
            <button key={action.label} type="button" aria-pressed={pressed(action)} onClick={() => act(action)}>
              {action.label}
            </button>
          ))}
          <div className="demo__controls">
            <button
              type="button"
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                } else {
                  show(current, variant.id, step >= end ? 0 : step, true);
                }
              }}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" disabled={step >= end} onClick={() => show(current, variant.id, step + 1)}>
              Step
            </button>
            <button type="button" disabled={step === 0 && !playing} onClick={() => show(current, variant.id, 0)}>
              Reset
            </button>
          </div>
        </div>

        <div className="demo__work">
          <Files
            files={shown.files}
            badges={shown.badges}
            open={open}
            onOpen={(path) => {
              touched.current = true;
              setPlaying(false);
              setOpened(path);
            }}
          />
          <Editor path={open} source={shown.files[open]} shown={shown} />
        </div>

        <ol className="demo__steps" ref={trail} aria-label="Steps">
          {variant.steps.map((s, i) => (
            <li key={s.label} className={clsx(i < step && 'is-done', i === step && 'is-now', s.error && 'is-wrong')}>
              <button
                type="button"
                aria-current={i === step ? 'step' : undefined}
                onClick={() => show(current, variant.id, i)}>
                {s.label}
              </button>
            </li>
          ))}
        </ol>

        <div className="demo__notes" aria-live={playing ? 'off' : 'polite'}>
          <p>{shown.note}</p>
          {shown.compare && <p className="demo__compare">{shown.compare}</p>}
        </div>

        <div className={clsx('demo__result', (shown.schema || shown.queries) && 'has-side')}>
          <Output lines={shown.out} />
          {shown.schema && <Schema columns={shown.schema} />}
          {shown.queries && <Count queries={shown.queries} />}
        </div>
      </div>

      <p className="demo__foot">Recorded from real runs of ant on PostgreSQL. Nothing runs in your browser.</p>
    </section>
  );
}
