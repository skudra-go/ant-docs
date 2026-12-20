// bump points doccheck, and so every sample and API link, at an ant release:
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

const cwd = join(dirname(fileURLToPath(import.meta.url)), 'doccheck');
const go = (...args) => execFileSync('go', args, {cwd, stdio: 'inherit'});

go('get', `github.com/skudra-go/ant@${version}`, 'github.com/skudra-go/ant/contrib/otel@latest');
go('mod', 'tidy');
go('run', './cmd/apiindex', '../../src/remark/api.json');
