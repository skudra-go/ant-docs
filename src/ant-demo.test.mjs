import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {after, before, describe, test} from 'node:test';
import {fileURLToPath} from 'node:url';

import {frame, scenarios} from './components/AntDemo/scenarios.mjs';

// The demo's files, built in a module that requires what doccheck requires, so the
// demo is held to the same release as every sample.
const doccheck = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'doccheck');
let root;

before(() => {
  root = mkdtempSync(join(tmpdir(), 'ant-demo-'));
});

after(() => rmSync(root, {recursive: true, force: true}));

function project(name, files) {
  const dir = join(root, name);

  mkdirSync(dir);
  cpSync(join(doccheck, 'go.sum'), join(dir, 'go.sum'));
  writeFileSync(
    join(dir, 'go.mod'),
    readFileSync(join(doccheck, 'go.mod'), 'utf8').replace(/^module .*$/m, 'module example.com/app'),
  );

  Object.entries(files).forEach(([path, source]) => {
    mkdirSync(dirname(join(dir, path)), {recursive: true});
    writeFileSync(join(dir, path), source);
  });

  return (...args) =>
    new Promise((resolve) => {
      const env = {...process.env, GOFLAGS: '-mod=mod', GOWORK: 'off'};

      execFile('go', args, {cwd: dir, env}, (error, stdout, stderr) =>
        resolve({failed: error !== null, text: (stdout + stderr).replaceAll('\r', '').replaceAll('\\', '/'), dir}),
      );
    });
}

const find = (id) => scenarios.find((s) => s.id === id);
const last = (scenario, variant) => frame(scenario, variant, variant.steps.length - 1);

// The files a scenario leaves out, so each one builds as a whole program.
const all = {...find('tracking').files, ...find('migrations').files};

const builds = scenarios.flatMap((scenario) =>
  scenario.variants.map((variant) => ({scenario, variant, shown: last(scenario, variant)})),
);

// Each builds on its own, so they run side by side.
describe('the demo against go', {concurrency: 4}, () => {
  for (const {scenario, variant, shown} of builds) {
    test(`the demo's ${scenario.id}/${variant.id} code says what go says`, async () => {
      const go = project(`${scenario.id}-${variant.id}`, {...all, ...shown.files});
      const {failed, text} = await go('build', './...');

      if (!shown.error) {
        assert.equal(text, '');
        assert.equal(failed, false);

        return;
      }

      const printed = shown.out.filter((line) => line.kind === 'bad' || line.kind === 'dim').map((line) => line.text);

      assert.equal(text.trim(), printed.join('\n'));
    });
  }

  test("the demo's migration files are the ones diff writes", async () => {
    const scenario = find('migrations');
    const before = frame(scenario, scenario.variants[0], 0).files;
    const done = last(scenario, scenario.variants[0]);
    const [first, second] = Object.keys(done.files).filter((path) => path.endsWith('.sql'));
    const go = project('diff', {...all, ...before, [first]: ''});
    const read = (dir, path) => readFileSync(join(dir, path), 'utf8').replaceAll('\r', '');

    // Start with no migrations at all, as diff writes its own first file.
    rmSync(join(root, 'diff', 'migrations'), {recursive: true});

    const {text, dir} = await go('run', './cmd/migrate', 'diff', 'create_tables');

    assert.equal(read(dir, first), done.files[first], text);

    Object.entries(done.files)
      .filter(([path]) => path.endsWith('.go'))
      .forEach(([path, source]) => writeFileSync(join(dir, path), source));

    const printed = await go('run', './cmd/migrate', 'diff', 'add_role');

    assert.equal(read(dir, second), done.files[second]);

    done.out
      .filter((line) => line.kind === 'text' || line.kind === 'warn')
      .forEach((line) => assert.ok(printed.text.includes(line.text), `${line.text}\nis not in\n${printed.text}`));
  });
});

test('every line a step marks is in the file it shows', () => {
  for (const scenario of scenarios) {
    for (const variant of scenario.variants) {
      variant.steps.forEach((_, i) => {
        const shown = frame(scenario, variant, i);
        const source = shown.files[shown.file];
        const marked = [
          ...(shown.spot ?? []),
          ...(shown.added ?? []),
          ...(shown.warned ?? []),
          ...(shown.error ? [shown.error.line] : []),
        ];

        assert.ok(source, `${scenario.id}/${variant.id} ${i} shows no file`);
        marked.forEach((line) => assert.ok(source.includes(line), `${scenario.id}/${variant.id} ${i}: ${line}`));
      });
    }
  }
});

test('every action leads to a variant and a step that exist', () => {
  for (const scenario of scenarios) {
    for (const action of scenario.actions) {
      const ids = action.toggle ?? [action.variant ?? scenario.variants[0].id];

      ids.forEach((id) => {
        const variant = scenario.variants.find((v) => v.id === id);

        assert.ok(variant, `${scenario.id}: ${id}`);
        assert.ok((action.step ?? 0) < variant.steps.length);
      });
    }
  }
});
