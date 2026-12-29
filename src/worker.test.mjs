// Run with `npm test`, which `npm run check` does.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import worker from './worker.mjs';

// The 404 page as the assets serve it: an ordinary page, which a browser may keep.
const env = {
  ASSETS: {
    async fetch(url) {
      assert.equal(new URL(url).pathname, '/404');

      return new Response('<h1>Page not found</h1>', {
        headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0', ETag: '"1"'},
      });
    },
  },
};

const get = (path, init) => worker.fetch(new Request(`https://antorm.dev${path}`, init), env);

test('a missing file gets the 404 page, which no browser may keep', async () => {
  for (const path of ['/assets/js/main.0123abcd.js', '/assets/css/styles.0123abcd.css', '/no-such-page', '/2016', '/vbx', '/tagged/x']) {
    const response = await get(path);

    assert.equal(response.status, 404, path);
    assert.equal(response.headers.get('cache-control'), 'no-store', path);
    assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8', path);
    assert.equal(response.headers.get('etag'), null, path);
    assert.equal(await response.text(), '<h1>Page not found</h1>', path);
  }
});

test('a path of the old blog or forum is gone, with the same page', async () => {
  for (const path of ['/2016/09/09/some-old-post/', '/vb', '/vb/showthread.php?t=1', '/feed', '/wp-login.php?x=1', '/tag/go/']) {
    const response = await get(path);

    assert.equal(response.status, 410, path);
    assert.equal(await response.text(), '<h1>Page not found</h1>', path);
  }
});

test('a HEAD request gets the status without the page', async () => {
  const response = await get('/no-such-page', {method: 'HEAD'});

  assert.equal(response.status, 404);
  assert.equal(await response.text(), '');
});

test("Cloudflare leaves missing files to the Worker, and doesn't run it for the others", () => {
  const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');

  assert.match(config, /^\s*"not_found_handling": "none"/m);
  assert.doesNotMatch(config, /"run_worker_first"/);
});
