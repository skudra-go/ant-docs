// Run with `npm test`, which `npm run check` does.

import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {compileSSGTemplate} = require('@docusaurus/core/lib/ssg/ssgTemplate');
const template = require('./html-template.js');

const page = (await compileSSGTemplate(template))({
  appHtml: '<main>text</main>',
  baseUrl: '/docs/',
  htmlAttributes: '',
  bodyAttributes: '',
  headTags: '',
  preBodyTags: '',
  postBodyTags: '',
  metaAttributes: [],
  scripts: ['assets/js/react.js', 'assets/js/main.js'],
  stylesheets: ['assets/css/styles.css'],
  noIndex: false,
  version: '3',
});

// load runs the page's script and returns the scripts it added, and a way to draw a
// frame and to let time pass.
function load() {
  const added = [];
  const frames = [];
  const timers = [];
  const source = page.match(/<script>([\s\S]*?)<\/script>/)[1];

  vm.runInNewContext(source, {
    document: {
      createElement: () => ({}),
      body: {appendChild: (script) => added.push(script)},
    },
    requestAnimationFrame: (f) => frames.push(f),
    setTimeout: (f, ms = 0) => timers.push({f, ms}),
  });

  return {
    added,
    frame: () => frames.splice(0).forEach((f) => f()),
    pass: (ms) => timers.filter((t) => t.ms <= ms).forEach((t) => timers.splice(timers.indexOf(t), 1)[0].f()),
  };
}

test('the scripts download at once and none blocks the page', () => {
  assert.match(page, /<link rel="preload" href="\/docs\/assets\/js\/react\.js" as="script"/);
  assert.match(page, /<link rel="preload" href="\/docs\/assets\/js\/main\.js" as="script"/);
  assert.doesNotMatch(page, /<script[^>]* src=/);
});

test('the scripts run once, in order, after the first frame', () => {
  const p = load();

  p.pass(500);
  assert.equal(p.added.length, 0);
  p.frame();
  assert.equal(p.added.length, 0, 'the frame has to be drawn first');
  p.pass(0);
  p.pass(1000);
  assert.deepEqual(
    p.added.map(({src, async}) => [src, async]),
    [
      ['/docs/assets/js/react.js', false],
      ['/docs/assets/js/main.js', false],
    ],
  );
});

test('the scripts run in a tab that never draws', () => {
  const p = load();

  p.pass(1000);
  assert.equal(p.added.length, 2);
});
