// Run with `npm test`, which `npm run check` does.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as original from 'prism-react-renderer';
import * as ours from './prism.js';

const require = createRequire(import.meta.url);
const theme = require('./theme/prism-ant.js');
const {prism} = require('../docusaurus.config.js').themeConfig;

// addLanguages does what the classic theme's prism-include-languages does.
function addLanguages(Prism) {
  globalThis.Prism = Prism;

  prism.additionalLanguages.forEach((name) => {
    const file = require.resolve(`prismjs/components/prism-${name}`);

    delete require.cache[file];
    require(file);
  });

  delete globalThis.Prism;
}

addLanguages(ours.Prism);
addLanguages(original.Prism);

function draw({Highlight}, language, code) {
  return renderToStaticMarkup(
    h(Highlight, {code, language, theme}, ({className, style, tokens, getLineProps, getTokenProps}) =>
      h(
        'pre',
        {className, style},
        tokens.map((line, i) =>
          h(
            'div',
            {key: i, ...getLineProps({line, className: i === 0 ? 'first' : undefined})},
            line.map((token, j) => h('span', {key: j, ...getTokenProps({token})})),
          ),
        ),
      ),
    ),
  );
}

const samples = {
  go: 'package main\n\n// A comment\nvar q = `raw\n\nstring` // and one more\n\nfunc (u User) Name() string {\n\treturn fmt.Sprintf("%d", 0x1F+1.5)\n}\n',
  sql: 'SELECT "u"."id", COUNT(*) -- all\nFROM users AS u /* two\nlines */ WHERE age > $1 AND name = \'O\'\'Neil\';',
  bash: '# run it\nexport A="$(go env GOPATH)/bin"\r\ngo test ./... | tail -n 5 && echo "done $A"',
  sh: 'cd ant && go build',
  json: '{"a": [1, true, null],\n "b": "c"}',
  yaml: 'on:\n  push: # both\n    branches: [main]\n  text: |\n    a\n    b',
  diff: '--- a\n+++ b\n@@ -1 +1 @@\n-old\n+new\n same',
  text: 'plain <text>\n\n  & more',
  GO: 'var x int',
  unknown: 'a\nb',
};

for (const [language, code] of Object.entries(samples)) {
  test(`Highlight draws ${language} as prism-react-renderer does`, () => {
    assert.equal(draw(ours, language, code), draw(original, language, code));
  });
}

test('Highlight draws empty code as prism-react-renderer does', () => {
  assert.equal(draw(ours, 'go', ''), draw(original, 'go', ''));
});

test('the listed languages are highlighted', () => {
  for (const language of ['go', 'sql', 'bash', 'json', 'yaml', 'diff']) {
    assert.match(draw(ours, language, samples[language]), /class="token (?!plain)/, language);
  }
});

// A fence in a language the original has and this site doesn't load would lose its
// colours without a word.
test('every fence in the docs and the blog is drawn as prism-react-renderer does', () => {
  const different = new Set();
  let fences = 0;

  for (const dir of ['docs', 'blog']) {
    const root = new URL(`../${dir}/`, import.meta.url);

    for (const name of readdirSync(root, {recursive: true}).filter((file) => /\.mdx?$/.test(file))) {
      const file = name.replaceAll('\\', '/');
      const text = readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n');

      for (const [, , language, code] of text.matchAll(/^[ \t]*(`{3,})([\w#+-]+)[^\n]*\n([\s\S]*?)\n[ \t]*\1[ \t]*$/gm)) {
        fences++;

        if (draw(ours, language, code) !== draw(original, language, code)) {
          different.add(`${language} in ${dir}/${file}`);
        }
      }
    }
  }

  assert.ok(fences > 1000, `found only ${fences} fences`);
  assert.deepEqual([...different], [], 'is the language in prism.additionalLanguages of docusaurus.config.js?');
});
