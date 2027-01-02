const {test} = require('node:test');
const assert = require('node:assert/strict');
const {lookUp, repositories} = require('./github-stats');

// A GitHub that answers each path with what it is given: a body, or an error.
function github(answers) {
  const asked = [];

  const fetch = async (url, options) => {
    const answer = answers[url.replace('https://api.github.com/repos/', '')];

    asked.push({url, options});

    if (answer instanceof Error) {
      throw answer;
    }

    return answer ? {ok: true, json: async () => answer} : {ok: false, status: 404};
  };

  return {asked, fetch};
}

test('the live cards of a page name their repositories, by source or else by link', () => {
  const page = [
    '<AppCard title="A" to="https://a.example" source="https://github.com/o/a" stats="Web" live>',
    '<AppCard title="B" to="https://github.com/o/b" stats="Web" live>',
    '<AppCard title="Not live" to="https://github.com/o/c" stats="Web">',
    '<AppCard title="No repository" to="https://d.example" stats="Web" live>',
    '<AppCard title="Only says it is live" to="https://github.com/o/e" stats="A live map">',
  ].join('\n');

  assert.deepEqual(repositories(page), ['o/a', 'o/b']);
  assert.deepEqual(repositories(page.replaceAll('\n', '\r\n')), ['o/a', 'o/b']);
});

test('finds the stars and the newest release', async () => {
  const {asked, fetch} = github({'o/a': {stargazers_count: 1234}, 'o/a/releases/latest': {tag_name: 'v1.2.0'}});

  assert.deepEqual(await lookUp('o/a', {fetch, token: 'secret'}), {stars: 1234, release: 'v1.2.0'});
  assert.ok(asked.every(({options}) => options.headers.Authorization === 'Bearer secret'));
});

test('sends no Authorization header without a token', async () => {
  const {asked, fetch} = github({'o/a': {}, 'o/a/releases/latest': {}});

  await lookUp('o/a', {fetch});
  assert.ok(asked.every(({options}) => !('Authorization' in options.headers)));
});

test('leaves out a number of stars too small to help', async () => {
  const release = {tag_name: 'v1.0.0'};
  const few = github({'o/a': {stargazers_count: 49}, 'o/a/releases/latest': release});
  const enough = github({'o/a': {stargazers_count: 50}, 'o/a/releases/latest': release});

  assert.deepEqual(await lookUp('o/a', few), {release: 'v1.0.0'});
  assert.deepEqual(await lookUp('o/a', enough), {stars: 50, release: 'v1.0.0'});
});

test('a failed lookup warns, leaves out what it was for, and keeps the rest', async () => {
  const warnings = [];
  const warn = (text) => warnings.push(text);
  const {fetch} = github({'o/a': new Error('offline'), 'o/a/releases/latest': {tag_name: 'v1.0.0'}});

  assert.deepEqual(await lookUp('o/a', {fetch, warn}), {release: 'v1.0.0'});
  assert.match(warnings.join('\n'), /o\/a: offline/);

  warnings.length = 0;
  assert.deepEqual(await lookUp('o/none', {fetch, warn}), {});
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /status 404/);
});

test('an answer that is not JSON is a failed lookup', async () => {
  const fetch = async () => ({
    ok: true,
    json: async () => {
      throw new SyntaxError('Unexpected token <');
    },
  });

  assert.deepEqual(await lookUp('o/a', {fetch, warn() {}}), {});
});
