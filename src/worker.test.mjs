// Run with `npm test`, which `npm run check` does.

import test from 'node:test';
import assert from 'node:assert/strict';

import worker from './worker.mjs';

const env = (status, body) => ({
  ASSETS: {
    fetch: async () => new Response(body, {status, headers: {'content-type': 'text/html'}}),
  },
});

const request = new Request('https://skudra.net/2016/09/09/some-old-post/');

test('a missing page under an old path is gone, with the 404 page as its body', async () => {
  const response = await worker.fetch(request, env(404, '<h1>Page not found</h1>'));

  assert.equal(response.status, 410);
  assert.equal(response.headers.get('content-type'), 'text/html');
  assert.equal(await response.text(), '<h1>Page not found</h1>');
});

test('a page that exists is served as it is', async () => {
  const response = await worker.fetch(request, env(200, 'page'));

  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'page');
});

test('a redirect from the asset handling passes through', async () => {
  const response = await worker.fetch(request, env(307, null));

  assert.equal(response.status, 307);
});
