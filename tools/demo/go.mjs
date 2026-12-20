// project writes Go files into a new module that requires what tools/doccheck
// requires, so the playground is held to the release every sample is checked
// against, and returns a function that runs go in it.
import {execFile} from 'node:child_process';
import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const doccheck = join(dirname(fileURLToPath(import.meta.url)), '..', 'doccheck');

export function project(dir, files) {
  mkdirSync(dir, {recursive: true});
  cpSync(join(doccheck, 'go.sum'), join(dir, 'go.sum'));
  writeFileSync(
    join(dir, 'go.mod'),
    readFileSync(join(doccheck, 'go.mod'), 'utf8').replace(/^module .*$/m, 'module example.com/app'),
  );

  write(dir, files);

  return (args, env = {}) =>
    new Promise((resolve) => {
      execFile(
        'go',
        args,
        {cwd: dir, env: {...process.env, GOFLAGS: '-mod=mod', GOWORK: 'off', ...env}, maxBuffer: 1 << 26},
        (error, stdout, stderr) =>
          resolve({
            failed: error !== null,
            stdout: stdout.replaceAll('\r', ''),
            stderr: stderr.replaceAll('\r', '').replaceAll('\\', '/'),
          }),
      );
    });
}

export function write(dir, files) {
  Object.entries(files).forEach(([path, source]) => {
    mkdirSync(dirname(join(dir, path)), {recursive: true});
    writeFileSync(join(dir, path), source);
  });
}

export function read(dir, path) {
  return readFileSync(join(dir, path), 'utf8').replaceAll('\r', '');
}

// diff runs `migrate diff` for each set of models, each from the same first
// migration, and returns what it wrote and printed.
export async function diffs(dir, first, cases) {
  const go = project(join(dir, 'base'), {'models/user.go': first, 'cmd/migrate/main.go': migrateGoSource});
  const made = await go(['run', './cmd/migrate', 'diff', 'create_tables']);

  if (made.failed) {
    throw new Error(made.stderr);
  }

  const history = join(dir, 'base', 'migrations');

  return Promise.all(
    cases.map(async ({key, models, name}, i) => {
      const at = join(dir, `case${i}`);
      const run = project(at, {'models/user.go': models, 'cmd/migrate/main.go': migrateGoSource});

      cpSync(history, join(at, 'migrations'), {recursive: true});

      const out = await run(['run', './cmd/migrate', 'diff', name]);
      const file = `migrations/versions/0002_${name}.up.sql`;
      let sql = null;

      try {
        sql = read(at, file);
      } catch {
        // No change: diff writes nothing.
      }

      // Its first line names the folder, which differs on every machine.
      const stdout = (out.stdout + out.stderr).split('\n').filter((l) => l && !l.startsWith('Migrations: '));

      return {key, file: sql === null ? null : file, sql, stdout};
    }),
  );
}

let migrateGoSource = '';

export function useMigrate(source) {
  migrateGoSource = source;
}
