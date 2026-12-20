import React, {useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {Highlight} from 'prism-react-renderer';
import antPrism from '@site/src/theme/prism-ant';
import * as pg from './playground.mjs';
import recorded from './recorded.json';

// AntDemo is a playground of four small examples. What go build says comes from
// playground.mjs's check(), whose rules src/ant-demo.test.mjs holds to the compiler,
// and every query, row and migration file was recorded from ant on PostgreSQL by
// `npm run record:demo`. Nothing compiles in the browser. `only` shows one tab, for a
// page that is about it.

const tabs = [
  {
    id: 'compile',
    tab: 'Compile check',
    lead: 'The compiler checks every column. Click the underlined field or value and change it.',
  },
  {
    id: 'tracking',
    tab: 'Change tracking',
    lead: 'SaveChanges writes only what changed. Turn the edits on and off.',
  },
  {
    id: 'migrations',
    tab: 'Migrations',
    lead: 'A struct change becomes a SQL file you review. Tick a field to add it.',
  },
  {
    id: 'relations',
    tab: 'Relations',
    lead: 'Relations load only when you ask. Turn Include on and off.',
  },
];

// renderLine draws a highlighted line, with parts of it replaced or marked: each cut
// covers the characters from..to and either puts a node in their place or adds a
// class to them.
function renderLine(line, getTokenProps, cuts = []) {
  const out = [];
  const placed = new Set();
  let offset = 0;

  const place = (at) => {
    cuts.forEach((cut, k) => {
      if (cut.node && !placed.has(k) && cut.from === at) {
        placed.add(k);
        out.push(<React.Fragment key={`node-${k}`}>{cut.node}</React.Fragment>);
      }
    });
  };

  line.forEach((token, i) => {
    const text = token.content;
    const bounds = new Set([0, text.length]);

    cuts.forEach((cut) => {
      [cut.from, cut.to].forEach((b) => {
        if (b > offset && b < offset + text.length) {
          bounds.add(b - offset);
        }
      });
    });

    const sorted = Array.from(bounds).sort((a, b) => a - b);

    for (let j = 0; j < sorted.length - 1; j++) {
      const from = offset + sorted[j];
      const to = offset + sorted[j + 1];

      place(from);

      const cut = cuts.find((c) => c.to > c.from && from >= c.from && to <= c.to);

      if (cut?.node) {
        continue;
      }

      const {key: _key, className, ...rest} = getTokenProps({
        token: {...token, content: text.slice(sorted[j], sorted[j + 1])},
      });

      out.push(<span key={`${i}-${j}`} className={clsx(className, cut?.className)} {...rest} />);
    }

    offset += text.length;
  });

  place(offset);

  return out;
}

// Code shows one file. Lines are numbered from start, and scroll sideways, or wrap
// when the file sits in the narrow column.
function Code({path, note, source, language = 'go', start = 1, mark, cuts, after, scroller, wrap}) {
  return (
    <figure className={clsx('demo__file', wrap && 'demo__file--wrap')}>
      <figcaption>
        <span className="demo__path">{path}</span>
        {note && <span className="demo__note">{note}</span>}
      </figcaption>
      <div className="demo__scroll" ref={scroller} tabIndex={0} role="region" aria-label={note ? `${path}, ${note}` : path}>
        <Highlight code={source.trimEnd()} language={language} theme={antPrism}>
          {({tokens, getTokenProps}) => (
            <pre style={{counterReset: `line ${start - 1}`}}>
              <code>
                {tokens.map((line, i) => {
                  const text = line.map((token) => token.content).join('');
                  const n = start + i;

                  return (
                    <React.Fragment key={i}>
                      <span className={clsx('demo__line', mark?.(text, n))}>
                        {renderLine(line, getTokenProps, cuts?.(text, n))}
                        {'\n'}
                      </span>
                      {after?.(n)}
                    </React.Fragment>
                  );
                })}
              </code>
            </pre>
          )}
        </Highlight>
      </div>
    </figure>
  );
}

// SQL as the database got it, broken before each clause so it reads without scrolling.
function Statements({list, labels = []}) {
  return (
    <div className="demo__statements">
      {list.map((statement, i) => (
        <div key={i} className="demo__statement">
          {labels[i] && <span className="demo__label">{labels[i]}</span>}
          <Highlight
            code={statement.sql.replace(/ (FROM|WHERE|ORDER BY|LIMIT|SET) /g, '\n$1 ')}
            language="sql"
            theme={antPrism}>
            {({tokens, getTokenProps}) => (
              <pre className="demo__sql">
                {tokens.map((line, j) => (
                  <span key={j} className="demo__sql-line">
                    {renderLine(line, getTokenProps)}
                    {'\n'}
                  </span>
                ))}
              </pre>
            )}
          </Highlight>
          {statement.args?.length > 0 && (
            <ul className="demo__args" aria-label="Arguments">
              {statement.args.map((arg, k) => (
                <li key={k}>
                  <code>
                    ${k + 1} = {arg}
                  </code>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function Status({kind, children}) {
  return (
    <p className={clsx('demo__status', `demo__status--${kind}`)} role="status">
      {children}
    </p>
  );
}

function Terminal({lines}) {
  return (
    <pre className="demo__terminal">
      {lines.map((line, i) => (
        <span key={i} className={clsx(line.kind && `demo__term--${line.kind}`)}>
          {line.text}
          {'\n'}
        </span>
      ))}
    </pre>
  );
}

function Toggle({pressed, onClick, children, code = true}) {
  return (
    <button type="button" className="demo__toggle" aria-pressed={pressed} onClick={onClick}>
      <span className="demo__tick" aria-hidden="true" />
      {code ? <code>{children}</code> : children}
    </button>
  );
}

// usePopover keeps a list next to the slot that opened it. It sits in the widget's
// root, so the code's scroller cannot clip it, and follows the slot as that scrolls.
function usePopover(root, anchor, scroller, open, deps) {
  const [at, setAt] = useState(null);

  useEffect(() => {
    if (!open || !anchor.current || !root.current) {
      setAt(null);

      return undefined;
    }

    const place = () => {
      const a = anchor.current.getBoundingClientRect();
      const r = root.current.getBoundingClientRect();
      const width = Math.min(300, r.width - 16);
      const left = Math.max(8, Math.min(a.left - r.left, r.width - width - 8));

      setAt({left, top: a.bottom - r.top + 4, width});
    };

    place();

    const box = scroller.current;

    window.addEventListener('resize', place);
    box?.addEventListener('scroll', place);

    return () => {
      window.removeEventListener('resize', place);
      box?.removeEventListener('scroll', place);
    };
  }, [open, ...deps]);

  return at;
}

function Popover({root, at, id, label, options, active, onPick, render}) {
  if (!at || !root.current) {
    return null;
  }

  return createPortal(
    <ul
      id={id}
      className="demo__popover"
      role="listbox"
      aria-label={label}
      style={{left: at.left, top: at.top, width: at.width}}
      onMouseDown={(event) => event.preventDefault()}>
      {options.map((option, i) => (
        <li
          key={option.key}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === active}
          className={clsx(i === active && 'is-active')}
          onClick={() => onPick(option)}>
          {render(option)}
        </li>
      ))}
    </ul>,
    root.current,
  );
}

const presets = [
  {label: 'Valid query', field: (age) => age, value: '18'},
  {label: 'Typo: &Users.Agee', field: () => 'Agee', value: '18'},
  {label: 'Wrong type: "18"', field: (age) => age, value: '"18"'},
];

const slotLine = pg.queriesTemplate.split('\n').findIndex((l) => l.includes('⟦field⟧')) + 1;
const slotText = pg.queriesTemplate.split('\n')[slotLine - 1];

// What the same mistake does when columns are strings.
function stringsNote(result, value) {
  if (result.slot === 'field') {
    return 'With string column names: go build succeeds and you hit the error at runtime.';
  }

  if (value === '"18"' && result.field.type === 'int') {
    return 'With string column names: go build succeeds, and the driver quietly turns "18" into 18.';
  }

  return 'With string column names: go build succeeds, and whether the query fails is decided at runtime.';
}

function CompileTab({root, state, set}) {
  const {field, value, renamed} = state;
  const id = useId().replace(/:/g, '');
  const age = renamed ? pg.ageRenamed : pg.agePlain;
  const result = pg.check(field, value, renamed);
  const [open, setOpen] = useState(null);
  const [active, setActive] = useState(0);
  const fieldRef = useRef(null);
  const valueRef = useRef(null);
  const scroller = useRef(null);

  const all = pg.fields(renamed);
  const matching = all.filter((f) => f.name.toLowerCase().startsWith(field.toLowerCase()));
  const fieldOptions = (matching.length ? matching : all).map((f) => ({key: f.name, ...f}));
  const valueOptions = pg.values.map((v) => ({key: v.text, ...v}));
  const options = open === 'value' ? valueOptions : fieldOptions;
  const anchor = open === 'value' ? valueRef : fieldRef;
  const at = usePopover(root, anchor, scroller, open, [field, value, renamed]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const away = (event) => {
      if (!anchor.current?.contains(event.target) && !event.target.closest?.('.demo__popover')) {
        setOpen(null);
      }
    };

    document.addEventListener('mousedown', away);

    return () => document.removeEventListener('mousedown', away);
  }, [open, anchor]);

  const pick = (option) => {
    if (open === 'value') {
      set({value: option.text});
      valueRef.current?.focus();
    } else {
      set({field: option.name});
      fieldRef.current?.focus();
    }

    setOpen(null);
  };

  const openList = (which) => {
    setOpen(which);
    setActive(which === 'value' ? Math.max(0, pg.values.findIndex((v) => v.text === value)) : 0);
  };

  // Arrows move through the list, Enter picks, Escape closes.
  const onKey = (which) => (event) => {
    const isOpen = open === which;
    const count = isOpen ? options.length : 0;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      if (!isOpen) {
        openList(which);
      } else {
        setActive((active + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
      }
    } else if (event.key === 'Enter' || (which === 'value' && event.key === ' ')) {
      event.preventDefault();

      if (isOpen && options[active]) {
        pick(options[active]);
      } else if (!isOpen) {
        openList(which);
      }
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setOpen(null);
    } else if (event.key === 'Tab') {
      setOpen(null);
    }
  };

  const fieldFrom = slotText.indexOf('⟦field⟧');
  const fieldTo = fieldFrom + field.length;
  const valueFrom = fieldTo + 2;
  const problemID = `${id}-problem`;
  const bad = !result.ok && !result.invalid ? result.slot : null;
  const listID = `${id}-list`;

  const fieldInput = (
    <input
      ref={fieldRef}
      className={clsx('demo__slot', 'demo__slot--field', (bad === 'field' || result.invalid) && 'demo__squiggle')}
      value={field}
      style={{width: `${Math.max(field.length, 1)}ch`}}
      spellCheck={false}
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      role="combobox"
      aria-label="Field after &Users."
      aria-autocomplete="list"
      aria-expanded={open === 'field'}
      aria-controls={listID}
      aria-activedescendant={open === 'field' && at ? `${listID}-${active}` : undefined}
      aria-invalid={result.slot === 'field' && !result.ok}
      aria-describedby={result.slot === 'field' && !result.ok ? problemID : undefined}
      onFocus={() => openList('field')}
      onClick={() => open !== 'field' && openList('field')}
      onChange={(event) => {
        set({field: event.target.value.replace(/[^A-Za-z0-9_]/g, '')});
        setOpen('field');
        setActive(0);
      }}
      onKeyDown={onKey('field')}
    />
  );

  const valueSlot = (
    <span
      ref={valueRef}
      className={clsx('demo__slot', 'demo__slot--value', bad === 'value' && 'demo__squiggle')}
      tabIndex={0}
      role="combobox"
      aria-label={`Value passed to ant.Gt: ${value}`}
      aria-haspopup="listbox"
      aria-expanded={open === 'value'}
      aria-controls={listID}
      aria-activedescendant={open === 'value' && at ? `${listID}-${active}` : undefined}
      aria-invalid={bad === 'value'}
      aria-describedby={bad === 'value' ? problemID : undefined}
      onClick={() => (open === 'value' ? setOpen(null) : openList('value'))}
      onKeyDown={onKey('value')}>
      {value}
    </span>
  );

  const problem = !result.ok && (
    <span className={clsx('demo__problem', result.invalid && 'demo__problem--hint')} id={problemID}>
      {result.invalid ? (
        <span>
          {field ? `${field} is not a field name. ` : ''}A field name is letters, digits and _, and does not start
          with a digit.
        </span>
      ) : (
        <span>{result.message}</span>
      )}
      <span className="demo__fixes">
        {result.near && (
          <button type="button" onClick={() => set({field: result.near})}>
            Change to {result.near}
          </button>
        )}
        {result.fixes?.map((fix) => (
          <button key={fix} type="button" onClick={() => set({value: fix})}>
            Use {fix}
          </button>
        ))}
        {result.slot === 'field' && !result.near && (
          <button
            type="button"
            onClick={() => {
              fieldRef.current?.focus();
              openList('field');
            }}>
            Show fields
          </button>
        )}
      </span>
    </span>
  );

  const user = pg.userGo(renamed).split('\n');
  const from = user.findIndex((l) => l.startsWith('type User struct'));
  const to = user.indexOf('}', from);
  const own = result.ok && result.field.own ? result.field.name : null;
  const promoted = result.ok && result.field.from;

  return (
    <>
      <div className="demo__controls">
        <div className="demo__presets" role="group" aria-label="Examples">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={field === p.field(age) && value === p.value}
              onClick={() => set({field: p.field(age), value: p.value})}>
              {p.label}
            </button>
          ))}
        </div>
        <Toggle
          pressed={renamed}
          code={false}
          onClick={() => {
            const swap = {[pg.agePlain]: pg.ageRenamed, [pg.ageRenamed]: pg.agePlain};

            set({renamed: !renamed, field: swap[field] ?? field});
          }}>
          Rename <code>Age</code> → <code>YearsOld</code>
        </Toggle>
      </div>

      <div className="demo__split">
        <div className="demo__code">
          <Code
            path="models/user.go"
            note="excerpt"
            source={user.slice(from, to + 1).join('\n')}
            start={from + 1}
            mark={(text) =>
              clsx(
                ((own && new RegExp(`^\\t${own}\\s`).test(text)) || (promoted && text.includes('ant.Base'))) && 'is-spot',
                renamed && text.includes(pg.ageRenamed) && 'is-added',
              )
            }
          />
          <Code
            path="models/queries.go"
            source={pg.queriesGo(field, value)}
            scroller={scroller}
            mark={(_, n) => n === slotLine && (result.ok ? 'is-spot' : 'is-error')}
            cuts={(_, n) =>
              n === slotLine
                ? [
                    {from: fieldFrom, to: fieldTo, node: fieldInput},
                    {from: valueFrom, to: valueFrom + value.length, node: valueSlot},
                  ]
                : []
            }
            after={(n) => n === slotLine && problem}
          />
          <Popover
            root={root}
            at={open ? at : null}
            id={listID}
            label={open === 'value' ? 'Values' : 'Fields of User'}
            options={options}
            active={active}
            onPick={pick}
            render={(option) =>
              open === 'value' ? (
                <>
                  <code>{option.text}</code>
                  <span className="demo__type">untyped {option.kind}</span>
                </>
              ) : (
                <>
                  <code>{option.name}</code>
                  <span className="demo__type">
                    {option.type}
                    {option.from && <span className="demo__from"> · {option.from}</span>}
                  </span>
                </>
              )
            }
          />
        </div>

        <div className="demo__result" aria-live="polite">
          {result.ok && (
            <>
              <Status kind="good">go build · passed</Status>
              <Statements list={recorded.compile[pg.compileKey(renamed, field, value)]} />
              <p className="demo__aside">
                Include(&amp;Users.Posts) loads the posts of every user it found in one more query, not one per
                user.
              </p>
            </>
          )}
          {bad && (
            <>
              <Status kind="bad">go build · failed</Status>
              <Terminal
                lines={[
                  {text: '$ go build ./...', kind: 'cmd'},
                  {text: '# example.com/app/models', kind: 'dim'},
                  {text: `models/queries.go:${result.at}: ${result.message}`, kind: 'bad'},
                ]}
              />
              <p className="demo__card">{stringsNote(result, value)}</p>
            </>
          )}
          {result.invalid && (
            <>
              <Status kind="idle">Waiting for a field name</Status>
              <p className="demo__aside">
                <code>&amp;Users.{field}</code> is not Go syntax yet, so there is no compiler message to show. Type a
                field name or pick one from the list.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const columns = ['id', 'name', 'email', 'age', 'updated_at'];
const bare = (v) => v.replace(/^"(.*)"$/, '$1');

function TrackingTab({state, set}) {
  const {age, name} = state;
  const run = recorded.tracking[pg.trackingKey(state)];
  const [find, update] = run.statements;
  const lineOf = (text) => Object.entries(pg.edits).find(([, edit]) => text.trim().replace(/^\/\/ /, '') === edit);

  return (
    <>
      <div className="demo__controls">
        <div className="demo__presets" role="group" aria-label="Edits">
          <Toggle pressed={age === 'inc'} onClick={() => set({age: age === 'inc' ? null : 'inc'})}>
            {pg.edits.inc}
          </Toggle>
          <Toggle pressed={age === 'zero'} onClick={() => set({age: age === 'zero' ? null : 'zero'})}>
            {pg.edits.zero}
          </Toggle>
          <Toggle pressed={name} onClick={() => set({name: !name})}>
            {pg.edits.name}
          </Toggle>
        </div>
      </div>

      <div className="demo__split">
        <div className="demo__code">
          <Code
            path="handlers/edit.go"
            source={pg.handlerGo(state)}
            mark={(text) => {
              const edit = lineOf(text);

              if (!edit) {
                return undefined;
              }

              return text.trim().startsWith('//') ? 'is-off' : 'is-spot';
            }}
          />
        </div>

        <div className="demo__result" aria-live="polite">
          <table className="demo__rows">
            <caption>
              users row 1, before and after <code>SaveChanges</code>
            </caption>
            <thead>
              <tr>
                <th scope="col">column</th>
                <th scope="col">before</th>
                <th scope="col">after</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => {
                const changed = run.before[c] !== run.after[c];

                return (
                  <tr key={c} className={clsx(changed ? 'is-changed' : 'is-same')}>
                    <th scope="row">{c}</th>
                    <td>{bare(run.before[c])}</td>
                    <td>{bare(run.after[c])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <Statements list={[find]} labels={['session.Users.Find']} />
          {update ? (
            <Statements list={[update]} labels={['session.SaveChanges: only the changed columns']} />
          ) : (
            <p className="demo__card demo__card--good">0 UPDATE queries sent: snapshot matches database.</p>
          )}
          {age === 'zero' && (
            <p className="demo__aside">
              Setting a field to its zero value is a change too: ant compares with what it loaded, not with zero.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

const addedColumns = {
  role: ['role', 'text', 'not null'],
  bio: ['bio', 'text', 'null'],
};

function MigrationsTab({state, set}) {
  const run = recorded.migrations[pg.migrationKey(state)];
  const name = pg.migrationName(state) ?? 'nothing';
  const any = pg.additions.some((a) => state[a.id]);
  const source = pg.migrationUserGo(state);
  const lines = source.split('\n');
  const configure = lines.findIndex((l) => l.startsWith('func (User) Configure'));
  const added = (text, n) =>
    (state.role && text === pg.additions[0].line) ||
    (state.bio && text === pg.additions[1].line) ||
    (configure >= 0 && n >= configure + 1 && n <= configure + 3);

  return (
    <>
      <div className="demo__controls">
        <div className="demo__presets" role="group" aria-label="Changes to User">
          {pg.additions.map((a) => (
            <label key={a.id} className="demo__check">
              <input type="checkbox" checked={Boolean(state[a.id])} onChange={() => set({[a.id]: !state[a.id]})} />
              <span>
                Add <code>{a.id === 'index' ? 'b.Index(&Users.Name)' : a.label}</code>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="demo__split">
        <div className="demo__code">
          <Code path="models/user.go" source={source} mark={(text, n) => added(text, n) && 'is-added'} />
        </div>

        <div className="demo__result" aria-live="polite">
          <Terminal
            lines={[
              {text: `$ go run ./cmd/migrate diff ${name}`, kind: 'cmd'},
              ...run.stdout.map((text) => ({text, kind: text.startsWith('Warning') ? 'warn' : undefined})),
            ]}
          />
          {run.sql ? (
            <Code
              path={run.file}
              note="Plain .sql: edit it or run it with your own tool"
              source={run.sql}
              language="sql"
              wrap
              mark={(text) => text.startsWith('-- WARNING') && 'is-warned'}
            />
          ) : (
            <p className="demo__card demo__card--good">No schema diff: models match migrations.</p>
          )}
          <table className="demo__rows demo__schema">
            <caption>{any ? 'users after up' : 'users, as the first migration made it'}</caption>
            <tbody>
              {pg.baseline.map(([c, type, extra]) => (
                <tr key={c}>
                  <th scope="row">{c}</th>
                  <td>{type}</td>
                  <td>{extra}</td>
                </tr>
              ))}
              {['role', 'bio']
                .filter((id) => state[id])
                .map((id) => (
                  <tr key={id} className="is-new">
                    <th scope="row">{addedColumns[id][0]}</th>
                    <td>{addedColumns[id][1]}</td>
                    <td>{addedColumns[id][2]}</td>
                  </tr>
                ))}
              {state.index && (
                <tr className="is-new">
                  <th scope="row">users_name_idx</th>
                  <td>index</td>
                  <td>(name)</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function RelationsTab({state, set}) {
  const {include} = state;
  const run = recorded.relations[include ? 'on' : 'off'];
  const count = run.statements.length;

  return (
    <>
      <div className="demo__controls">
        <button
          type="button"
          className="demo__switch"
          role="switch"
          aria-checked={include}
          onClick={() => set({include: !include})}>
          <span className="demo__knob" aria-hidden="true" />
          <code>Include(&amp;Users.Posts)</code>
          <span className="demo__switch-state">{include ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      <div className="demo__split">
        <div className="demo__code">
          <Code
            path="models/relations.go"
            source={pg.relationsGo(include)}
            mark={(text) => text.includes('Include(') && (include ? 'is-spot' : 'is-off')}
          />
        </div>

        <div className="demo__result" aria-live="polite">
          <Status kind="good">
            {count} SQL {count === 1 ? 'statement' : 'statements'}
          </Status>
          <Statements list={run.statements} />
          <table className="demo__rows demo__shape">
            <caption>What All returns, first three of 10</caption>
            <tbody>
              {run.names.map((n, i) => {
                const posts = run.posts[i];

                return (
                  <tr key={n}>
                    <th scope="row">
                      users[{i}] <span className="demo__dim">{n}</span>
                    </th>
                    <td>
                      <code>
                        .Posts ={' '}
                        {posts === null ? 'nil' : posts === 0 ? '[]' : `[${posts} posts]`}
                      </code>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {include ? (
            <p className="demo__aside">
              {run.names[1]} has no posts, so <code>Posts</code> is an empty slice: loaded, and empty.
            </p>
          ) : (
            <>
              <p className="demo__card demo__card--good">
                <code>user.Posts == nil</code>: Not loaded: ant never fires hidden lazy queries.
              </p>
              <p className="demo__aside">
                An ORM that loads on first touch would send 1 + 10 = 11 queries for a loop over these users: the 1 + N
                problem.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const first = {
  compile: {field: pg.agePlain, value: '18', renamed: false},
  tracking: {age: 'inc', name: false},
  migrations: {role: true, bio: false, index: false},
  relations: {include: true},
};

export default function AntDemo({only}) {
  const links = useBrokenLinks();
  const {hash} = useLocation();
  const root = useRef(null);
  const tabRefs = useRef({});
  const [current, setCurrent] = useState(only ?? tabs[0].id);
  const [states, setStates] = useState(first);
  const tab = tabs.find((t) => t.id === current);

  if (!only) {
    tabs.forEach((t) => links.collectAnchor(`demo-${t.id}`));
  }

  // A link such as /#demo-migrations opens its tab.
  useEffect(() => {
    const id = hash.replace('#demo-', '');

    if (!only && hash.startsWith('#demo-') && tabs.some((t) => t.id === id)) {
      setCurrent(id);
    }
  }, [hash, only]);

  const onTabKey = (event) => {
    const at = tabs.findIndex((t) => t.id === current);
    const to = {
      ArrowRight: (at + 1) % tabs.length,
      ArrowLeft: (at + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];

    if (to === undefined) {
      return;
    }

    event.preventDefault();
    setCurrent(tabs[to].id);
    tabRefs.current[tabs[to].id].focus();
  };

  const set = (change) => setStates((s) => ({...s, [current]: {...s[current], ...change}}));
  const panel = `demo-panel${only ? `-${only}` : ''}`;
  const Tab = {compile: CompileTab, tracking: TrackingTab, migrations: MigrationsTab, relations: RelationsTab}[current];

  return (
    <section ref={root} className="demo" aria-label="ant playground">
      <div className="demo__bar">
        <span className="demo__dots" aria-hidden="true" />
        {only ? (
          <span className="demo__title">{tab.tab}</span>
        ) : (
          <div className="demo__tabs" role="tablist" aria-label="Examples" onKeyDown={onTabKey}>
            {tabs.map((t) => (
              <button
                key={t.id}
                id={`demo-${t.id}`}
                ref={(node) => {
                  tabRefs.current[t.id] = node;
                }}
                type="button"
                role="tab"
                aria-selected={t.id === current}
                aria-controls={panel}
                tabIndex={t.id === current ? 0 : -1}
                onClick={() => setCurrent(t.id)}>
                {t.tab}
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
        <p className="demo__lead">{tab.lead}</p>
        <Tab key={current} root={root} state={states[current]} set={set} />
      </div>

      <p className="demo__foot">
        The go build messages use Go&apos;s wording and are tested against the compiler. The SQL, rows and files were
        recorded from ant on PostgreSQL. Nothing compiles in your browser.
      </p>
    </section>
  );
}
