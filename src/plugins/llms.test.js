// Run with `npm test`, which `npm run check` does.

const test = require('node:test');
const assert = require('node:assert/strict');

const {toMarkdown, headers, mdPath} = require('./llms');

const options = {
  link: (to) => `https://site${to}.md`,
  testsURL: 'https://repo/tests',
};

const md = (lines) => toMarkdown(lines.join('\n'), options);

test('drops front matter and imports, but not Go imports in a fence', () => {
  const out = md([
    '---',
    'title: T',
    '---',
    "import Tabs from '@theme/Tabs';",
    '',
    '```go',
    'import (',
    '\t"fmt"',
    ')',
    '```',
  ]);

  assert.equal(out, '```go\nimport (\n\t"fmt"\n)\n```');
});

test('drops spotlight comments and keeps the marked text', () => {
  const out = md([
    '```go marks title="ant"',
    '// spot-start',
    'db.Users.Where(ant.Lte(⟦-:&Users.Agee⟧, 18))',
    '// spot-end',
    '-- spot-next-line',
    'x := ⟦+:y⟧',
    '```',
  ]);

  assert.equal(out, 'ant:\n\n```go\ndb.Users.Where(ant.Lte(&Users.Agee, 18))\nx := y\n```');
});

test('says a compile-fail sample does not compile', () => {
  const out = md(['```go compile-fail', 'bad()', '```']);

  assert.match(out, /^This does not compile, on purpose:\n\n```go\n/);
});

test('drops MDX comments, with the fences inside them', () => {
  const out = md(['before', '{/*', '```go', 'hidden()', '```', '*/}', 'after']);

  assert.equal(out, 'before\nafter');
});

test('labels other libraries apart from ant', () => {
  const out = md(['<Compare>', '<Others>', '<Lib>', 'gorm', '</Lib>', '</Others>', '<Ant>', 'ant', '</Ant>', '</Compare>']);

  assert.equal(out, 'Other libraries, for comparison. This is not ant code:\ngorm\nThe same in ant:\nant');
});

test('turns tabs, routes, tests and collapsible code into Markdown', () => {
  const out = md([
    '<Tabs groupId="db">',
    '<TabItem value="sqlite" label="SQLite" default>',
    'one',
    '</TabItem>',
    '</Tabs>',
    '<Routes>',
    '  <Route to="/quick-start" title="Quick start">A program.</Route>',
    '</Routes>',
    '<Tests path="writing/insert_test.go" />',
    '<CollapsibleCode title="models.go" note="x">',
    '</CollapsibleCode>',
  ]);

  assert.equal(
    out,
    [
      '**SQLite:**',
      'one',
      '- [Quick start](https://site/quick-start.md): A program.',
      'Tested in [tests/features/writing/insert_test.go](https://repo/tests/writing/insert_test.go).',
      'models.go:',
    ].join('\n'),
  );
});

test('drops widgets, heading ids, and rewrites site links', () => {
  const out = md([
    '<SaveDemo />',
    '## Old name {#old-name}',
    'See [keys](/models/keys#composite) and [the file](pathname:///llms.txt), not [Go](https://go.dev).',
  ]);

  assert.equal(
    out,
    '## Old name\nSee [keys](https://site/models/keys#composite.md) and [the file](https://site/llms.txt.md), not [Go](https://go.dev).',
  );
});

test('a quote keeps its words, who said them and the source, and a video card its link', () => {
  const out = md([
    '<Quotes>',
    '  <Quote by="A Gopher on r/golang" where="Read the thread" href="https://r.example/1">looks great</Quote>',
    '  <Quote by="A Gopher on Slack">nice</Quote>',
    '</Quotes>',
    '<VideoCard id="abc" title="A video" by="Someone on YouTube">"A line."</VideoCard>',
  ]);

  assert.equal(
    out,
    [
      '> "looks great"',
      '>',
      '> A Gopher on r/golang ([source](https://r.example/1))',
      '',
      '> "nice"',
      '>',
      '> A Gopher on Slack',
      '',
      '[A video](https://www.youtube.com/watch?v=abc), Someone on YouTube: "A line."',
    ].join('\n'),
  );
});

test('fails on a component it has no Markdown for', () => {
  assert.throws(() => md(['<NewWidget />']), /no Markdown form for <NewWidget>/);
});

test('fails on an unclosed fence', () => {
  assert.throws(() => md(['```go', 'x']), /unclosed/);
});

test('a feature card becomes a linked heading, and a project card names its source', () => {
  const out = md([
    '<FeatureGrid>',
    '<FeatureCard title="N+1 warnings" to="/tooling/diagnostics">',
    '',
    'A warning per repeated query.',
    '',
    '</FeatureCard>',
    '<ProjectCard title="ledger" to="/examples#ledger" source="https://github.com/o/r/tree/main/ledger">',
    '',
    'Bookkeeping.',
    '',
    '</ProjectCard>',
    '</FeatureGrid>',
  ]);

  assert.equal(
    out,
    [
      '### [N+1 warnings](https://site/tooling/diagnostics.md)',
      '',
      'A warning per repeated query.',
      '',
      '### [ledger](https://site/examples#ledger.md)',
      '',
      'Source: https://github.com/o/r/tree/main/ledger',
      '',
      'Bookkeeping.',
    ].join('\n'),
  );
});

test('an app card becomes a section with its site, its facts, its source and its text', () => {
  const out = md([
    '<AppGrid>',
    '<AppCard title="Rides" badge="In production" to="https://rides.example" source="https://github.com/o/rides" icon="rides.webp" tint="#79242a" tile="#fdfdfd" stats="5K+ downloads · iOS and web" screenshot="rides-app" alt="The app">',
    '',
    'A bus app.',
    '',
    '</AppCard>',
    '<AppCard title="Server" to="https://github.com/o/server" icon="server.svg" tint="#3fc6cf" tile="#15191e" stats="Self-hosted" live>',
    '',
    'A media server.',
    '',
    '</AppCard>',
    '</AppGrid>',
  ]);

  assert.equal(
    out,
    [
      '### [Rides](https://rides.example)',
      '',
      'In production · 5K+ downloads · iOS and web',
      '',
      'Source: https://github.com/o/rides',
      '',
      'A bus app.',
      '',
      '### [Server](https://github.com/o/server)',
      '',
      'Self-hosted',
      '',
      'A media server.',
    ].join('\n'),
  );
});

// Applies a _headers file to a path the way Cloudflare documents it: one splat per
// pattern, captured as :splat; rules in byte order of their pattern, not file
// order; "! Name" drops what an earlier rule set; a name set twice joins with ", ".
function apply(file, pathname) {
  const rules = [];

  for (const line of file.split('\n')) {
    if (line === '' || line.startsWith('#')) {
      continue;
    }

    if (!/^\s/.test(line)) {
      rules.push({pattern: line, lines: []});
    } else {
      rules[rules.length - 1].lines.push(line.trim());
    }
  }

  rules.sort((a, b) => Buffer.compare(Buffer.from(a.pattern), Buffer.from(b.pattern)));

  const out = {};

  for (const {pattern, lines} of rules) {
    const [before, after = null] = pattern.split('*');
    const re = after === null ? `^${esc(before)}$` : `^${esc(before)}(.*)${esc(after)}$`;
    const m = pathname.match(new RegExp(re));

    if (!m) {
      continue;
    }

    for (const line of lines) {
      if (line.startsWith('! ')) {
        delete out[line.slice(2)];

        continue;
      }

      const [, name, value] = line.match(/^([^:]+):\s*(.*)$/);
      const v = value.replace(':splat', m[1] ?? '');

      out[name] = out[name] ? `${out[name]}, ${v}` : v;
    }
  }

  return out;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test("each Markdown copy names its page as canonical, the home page's too", () => {
  const file = headers({site: 'https://antorm.dev', baseUrl: '/'});

  for (const [permalink, page] of [
    ['/', 'https://antorm.dev/'],
    ['/why-ant', 'https://antorm.dev/why-ant'],
    ['/queries/joins', 'https://antorm.dev/queries/joins'],
    // A folder's index page, whose permalink has lost its trailing slash.
    ['/transactions', 'https://antorm.dev/transactions'],
  ]) {
    assert.deepEqual(apply(file, mdPath(permalink)), {Link: `<${page}>; rel="canonical"`}, permalink);
  }
});

test('llms-full.txt is noindex, and nothing else gets headers', () => {
  const file = headers({site: 'https://antorm.dev', baseUrl: '/'});

  assert.deepEqual(apply(file, '/llms-full.txt'), {'X-Robots-Tag': 'noindex'});
  assert.deepEqual(apply(file, '/llms.txt'), {});
  assert.deepEqual(apply(file, '/queries/joins'), {});
});

test('headers follow a base URL', () => {
  const file = headers({site: 'https://example.com/docs', baseUrl: '/docs/'});

  assert.deepEqual(apply(file, '/docs/queries/joins.md'), {Link: '<https://example.com/docs/queries/joins>; rel="canonical"'});
  assert.deepEqual(apply(file, '/docs/index.md'), {Link: '<https://example.com/docs/>; rel="canonical"'});
  assert.deepEqual(apply(file, '/queries/joins.md'), {});
});

test('the headers stay within Cloudflare limits: 100 rules, 2,000 characters a line', () => {
  const lines = headers({site: 'https://antorm.dev', baseUrl: '/'}).split('\n');

  assert.ok(lines.filter((l) => l !== '' && !/^[\s#]/.test(l)).length <= 100);
  assert.ok(lines.every((l) => l.length <= 2000));
  assert.ok(lines.filter((l) => l.startsWith('  !')).every((l) => /^ {2}! \S/.test(l)), 'a detach needs a space after !');
});
