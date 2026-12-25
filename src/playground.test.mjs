import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';

import {cards, differ, literal, names, parts, runs, start, tokens} from './components/Playground/sql.mjs';
import recorded from './components/Playground/recorded.json' with {type: 'json'};
import api from './remark/api.json' with {type: 'json'};

const text = (list) => list.map((t) => t.text).join('');
const marked = (list) => runs(list).filter((r) => r.differs).map((r) => text(r.tokens));

test('the playground runs the release the docs describe', () => {
  const mod = readFileSync(new URL('../tools/playground/go.mod', import.meta.url), 'utf8');

  assert.equal(mod.match(/skudra-go\/ant (v\S+)/)[1], api.version);
});

test('an example starts with its own lines and values', () => {
  const lines = [
    {code: 'f(«age:18», «name:Ann»)', key: 'a'},
    {code: 'g()', key: 'b', off: true},
  ];

  assert.deepEqual(start({lines}), {on: {a: true, b: false}, ints: {age: 18}, texts: {name: 'Ann'}});
});

test('parts keep all of a line of Go', () => {
  for (const {lines} of recorded.examples) {
    for (const {code} of lines) {
      const joined = parts(code)
        .map((p) => (p.field ? code.match(new RegExp(`«${p.field}:[^»]*»`))[0] : p.text))
        .join('');

      assert.equal(joined, code);
    }
  }
});

test('tokens keep all of a statement, and give each placeholder its argument', () => {
  const squeeze = (s) => s.replace(/\s+/g, ' ').trim();

  for (const outputs of Object.values(recorded.start)) {
    for (const {statements} of outputs) {
      for (const s of statements) {
        const list = tokens(s);

        assert.equal(squeeze(text(list)), squeeze(s.sql));
        assert.deepEqual(new Set(list.filter((t) => 'arg' in t).map((t) => literal(t.arg))), new Set(s.args.map(literal)));
      }
    }
  }
});

test('each clause starts a line, and BETWEEN keeps its AND', () => {
  const list = tokens({sql: 'SELECT a FROM t WHERE a BETWEEN $1 AND $2 AND (b OR c) LIMIT 1', args: [1, 2]});

  assert.equal(text(list), 'SELECT a\nFROM t\nWHERE a BETWEEN $1 AND $2\n  AND (b OR c)\nLIMIT 1');
});

test('placeholders and quotes are no difference, and other words are', () => {
  const pg = tokens({sql: 'SELECT "a" FROM "t" WHERE "a" > $1 LIMIT $2', args: [1, 2]});

  assert.deepEqual(marked(differ(pg, tokens({sql: 'SELECT `a` FROM `t` WHERE `a` > ? LIMIT ?', args: [1, 2]}))), []);
  assert.deepEqual(
    marked(differ(pg, tokens({sql: 'SELECT TOP (@p1) [a] FROM [t] WHERE [a] > @p2', args: [2, 1]}))),
    ['TOP (@p1)'],
  );
});

test('databases that got the same share a card, and an error is not compared', () => {
  const statements = [{sql: 'SELECT 1', args: []}];
  const list = cards([
    {database: 'A', statements},
    {database: 'B', statements},
    {database: 'C', statements: [{sql: 'SELECT 2', args: []}], error: 'no'},
  ]);

  assert.deepEqual(list.map((c) => c.names), [['A', 'B'], ['C']]);
  assert.deepEqual(marked(list[1].sent[0]), []);
});

test('values and names read as they would in SQL and in a sentence', () => {
  assert.deepEqual([null, "O'Hara", 3, true, [1, 2]].map(literal), ['NULL', "'O''Hara'", '3', 'true', '{1, 2}']);
  assert.deepEqual([['a'], ['a', 'b'], ['a', 'b', 'c']].map(names), ['a', 'a and b', 'a, b and c']);
});

// What the browser loads, run here: npm run playground writes it before the tests.
test('the WebAssembly answers what is recorded, for every example', async () => {
  const file = (name) => new URL(`../static/ant-wasm/${name}`, import.meta.url);

  await import(file('wasm_exec.js'));

  const go = new globalThis.Go();
  const {instance} = await WebAssembly.instantiate(gunzipSync(readFileSync(file('ant.wasm.gz'))), go.importObject);
  const run = await new Promise((resolve, reject) => {
    globalThis.antPlayground = resolve;
    go.run(instance).then(() => reject(new Error('ant stopped')), reject);
  });

  for (const example of recorded.examples) {
    assert.deepEqual(JSON.parse(run(example.id, JSON.stringify(start(example)))), recorded.start[example.id]);
  }

  assert.match(JSON.parse(run('nothing', '{}')).error, /no example/);
  assert.ok(JSON.parse(run('filter', '{')).error);
});
