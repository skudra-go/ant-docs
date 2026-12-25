// bump points doccheck, and so every sample and API link, and the playground at an
// ant release:
//
//   npm run bump v0.9.0
//
// contrib/otel is a module of its own and is tagged apart from ant, so it moves
// to its newest version.

import {execFileSync} from 'node:child_process';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const version = process.argv[2] ?? '';

if (!/^v\d+\.\d+\.\d+$/.test(version)) {
  console.error('usage: npm run bump v0.9.0');
  process.exit(1);
}

const tools = dirname(fileURLToPath(import.meta.url));
const run = (module) => (...args) => execFileSync('go', args, {cwd: join(tools, module), stdio: 'inherit'});
const go = run('doccheck');
const playground = run('playground');

go('get', `github.com/skudra-go/ant@${version}`, 'github.com/skudra-go/ant/contrib/otel@latest');
go('mod', 'tidy');
go('run', './cmd/apiindex', '../../src/remark/api.json');

// The playground runs the release too. Its SQL is recorded again, so a release that
// changes some shows it in the diff.
playground('get', `github.com/skudra-go/ant@${version}`);
playground('mod', 'tidy');
playground('test', '.', '-update');
