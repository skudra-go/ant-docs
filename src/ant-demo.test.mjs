import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, before, test} from 'node:test';

import * as pg from './components/AntDemo/playground.mjs';
import recorded from './components/AntDemo/recorded.json' with {type: 'json'};
import {diffs, project, useMigrate} from '../tools/demo/go.mjs';

// The playground on the home page, held to go build and to migrate diff. Its SQL was
// recorded on PostgreSQL by tools/demo/record.mjs, which the test can't run without
// a database: run it again when ant's SQL changes.
let root;

before(() => {
  root = mkdtempSync(join(tmpdir(), 'ant-demo-'));
});

after(() => rmSync(root, {recursive: true, force: true}));

const rename = (source, from, to) => source.replace(`func ${from}(`, `func ${to}(`);

const misspelled = ['Agee', 'FooBar', 'age', 'AGE', 'email', 'posts', 'base', 'id', 'createdat', '_', 'Users', 'Configure'];

for (const renamed of [false, true]) {
  test(`what the playground says go build prints is what it prints (${renamed ? 'YearsOld' : 'Age'})`, async () => {
    const other = renamed ? pg.agePlain : pg.ageRenamed;
    const names = [...pg.fields(renamed).map((f) => f.name), ...misspelled, other];
    const cases = names.flatMap((name) => pg.values.map((v) => ({name, value: v.text})));
    const files = {'models/user.go': pg.userGo(renamed)};

    cases.forEach((c, i) => {
      files[`models/q${i}.go`] = rename(pg.queriesGo(c.name, c.value), 'Adults', `Q${i}`);
    });

    // -e reports every error, not the first ten.
    const {stderr} = await project(join(root, `compile-${renamed}`), files)(['build', '-gcflags=-e', './models']);

    cases.forEach((c, i) => {
      const said = stderr
        .split('\n')
        .filter((line) => line.startsWith(`models/q${i}.go:`))
        .map((line) => line.slice(`models/q${i}.go:`.length));
      const expected = pg.check(c.name, c.value, renamed);

      if (expected.ok) {
        assert.deepEqual(said, [], `${c.name} ${c.value}`);
        assert.ok(recorded.compile[pg.compileKey(renamed, c.name, c.value)], `no SQL for ${c.name} ${c.value}`);
      } else {
        assert.deepEqual(said, [`${expected.at}: ${expected.message}`], `${c.name} ${c.value}`);
      }
    });
  });
}

function gofmt(dir) {
  return new Promise((resolve) => {
    execFile('gofmt', ['-l', '.'], {cwd: dir}, (error, stdout, stderr) => resolve(error ? stderr : stdout.trim()));
  });
}

test('every file the playground shows builds and is gofmt-ed', async () => {
  const files = {
    'models/user.go': pg.userGo(false),
    'models/relations_on.go': rename(pg.relationsGo(true), 'FirstTen', 'On'),
    'models/relations_off.go': pg.relationsGo(false),
    'models/queries.go': pg.queriesGo(pg.agePlain, '18'),
  };

  pg.trackingCases.forEach((c, i) => {
    files[`handlers/h${i}.go`] = rename(pg.handlerGo(c), 'Edit', `Edit${i}`);
    assert.ok(recorded.tracking[pg.trackingKey(c)], pg.trackingKey(c));
  });

  const dir = join(root, 'shown');
  const go = project(dir, files);
  const built = await go(['vet', './...']);

  assert.equal(built.stderr, '');
  assert.equal(await gofmt(dir), '');

  const renamed = join(root, 'renamed');

  await project(renamed, {'models/user.go': pg.userGo(true)})(['vet', './...']);
  assert.equal(await gofmt(renamed), '');
  assert.deepEqual(Object.keys(recorded.relations).sort(), ['off', 'on']);
});

test("the playground's migrations are the ones diff writes", async () => {
  useMigrate(pg.migrateGo);

  const made = await diffs(
    join(root, 'migrations'),
    pg.migrationUserGo({}),
    pg.migrationCases.map((on) => ({key: pg.migrationKey(on), models: pg.migrationUserGo(on), name: pg.migrationName(on) ?? 'nothing'})),
  );

  for (const {key, ...m} of made) {
    assert.deepEqual(m, recorded.migrations[key], key || 'no change');
  }

  for (const on of pg.migrationCases) {
    const dir = join(root, `fmt-${pg.migrationKey(on) || 'none'}`);

    project(dir, {'models/user.go': pg.migrationUserGo(on)});
    assert.equal(await gofmt(dir), '', pg.migrationKey(on));
  }
});
