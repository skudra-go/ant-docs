import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

import {changed, key} from '../tools/indexnow.mjs';

const sitemap = (pages) =>
  `<?xml version="1.0"?><urlset>${Object.entries(pages)
    .map(([path, date]) => `<url><loc>https://antorm.dev${path}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`)
    .join('')}</urlset>`;

test('submits pages that are new, changed or gone, and no others', () => {
  const before = sitemap({'/': '2026-12-01', '/a': '2026-12-01', '/old': '2026-12-01', '/undated': ''});
  const after = sitemap({'/': '2026-12-01', '/a': '2026-12-27', '/new': '2026-12-27', '/undated': ''});

  assert.deepEqual(changed(before, after), [
    'https://antorm.dev/a',
    'https://antorm.dev/new',
    'https://antorm.dev/old',
  ]);
});

test('submits a page that changed twice in one day', () => {
  const before = sitemap({'/a': '2026-12-26T15:38:58.000Z', '/b': '2026-12-26T15:38:58.000Z'});
  const after = sitemap({'/a': '2026-12-26T23:25:58.000Z', '/b': '2026-12-26T15:38:58.000Z'});

  assert.deepEqual(changed(before, after), ['https://antorm.dev/a']);
});

test('submits nothing when the live sitemap could not be read', () => {
  assert.deepEqual(changed('', sitemap({'/': '2026-12-01'})), []);
  assert.deepEqual(changed('<html>502</html>', sitemap({'/': '2026-12-01'})), []);
});

test('the site serves the key', () => {
  assert.equal(readFileSync(new URL(`../static/${key}.txt`, import.meta.url), 'utf8'), key);
});
