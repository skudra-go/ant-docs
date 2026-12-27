// Run with `npm test`, which `npm run check` does.

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  softwareSourceCode,
  webSite,
  breadcrumbList,
  techArticle,
} = require('./structured-data.mjs');

const site = 'https://antorm.dev';

// The shape Docusaurus gives a sidebar: html group labels, links to docs,
// categories without a page, and links out.
const sidebar = [
  {type: 'html', value: 'Get started', className: 'sidebar-group'},
  {type: 'link', docId: 'index', label: 'Introduction', href: '/'},
  {type: 'link', docId: 'why-ant', label: 'Why ant', href: '/why-ant'},
  {
    type: 'category',
    label: 'Queries',
    items: [
      {type: 'link', docId: 'queries/conditions', label: 'Conditions', href: '/queries/conditions'},
      {type: 'link', docId: 'queries/joins', label: 'Joins', href: '/queries/joins'},
    ],
  },
  {
    type: 'category',
    label: 'Transactions',
    items: [
      {type: 'link', docId: 'transactions/transactions', label: 'Transactions', href: '/transactions/'},
      {type: 'link', docId: 'transactions/retries', label: 'Retries', href: '/transactions/retries'},
    ],
  },
  {
    type: 'category',
    label: 'Reference',
    items: [
      {type: 'link', label: 'API on pkg.go.dev', href: 'https://pkg.go.dev/github.com/skudra-go/ant'},
      {type: 'link', docId: 'reference/databases', label: 'Databases', href: '/reference/databases'},
    ],
  },
];

const crumbs = (permalink, title = 'T') =>
  breadcrumbList({site, home: '/', sidebarItems: sidebar, permalink, title});

const pairs = (list) => list.itemListElement.map((e) => [e.position, e.name, e.item]);

test('a page in a category: home, the category, the page', () => {
  assert.deepEqual(pairs(crumbs('/queries/joins')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Queries', 'https://antorm.dev/queries/conditions'],
    [3, 'Joins', 'https://antorm.dev/queries/joins'],
  ]);
});

test('the first page of a category does not repeat its own URL', () => {
  assert.deepEqual(pairs(crumbs('/queries/conditions')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Conditions', 'https://antorm.dev/queries/conditions'],
  ]);
});

test("a folder's index page drops the trailing slash, like its canonical URL", () => {
  assert.deepEqual(pairs(crumbs('/transactions/')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Transactions', 'https://antorm.dev/transactions'],
  ]);

  assert.deepEqual(pairs(crumbs('/transactions/retries')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Transactions', 'https://antorm.dev/transactions'],
    [3, 'Retries', 'https://antorm.dev/transactions/retries'],
  ]);
});

test('a category that opens with a link out stands for its first doc', () => {
  assert.deepEqual(pairs(crumbs('/reference/databases')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Databases', 'https://antorm.dev/reference/databases'],
  ]);
});

test('a top-level page: home and the page', () => {
  const list = crumbs('/why-ant');

  assert.equal(list['@type'], 'BreadcrumbList');
  assert.deepEqual(pairs(list), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Why ant', 'https://antorm.dev/why-ant'],
  ]);
});

test('the home page gets no trail', () => {
  assert.equal(crumbs('/'), null);
});

test('a page outside the sidebar uses its title', () => {
  assert.deepEqual(pairs(crumbs('/hidden', 'Hidden page')), [
    [1, 'Home', 'https://antorm.dev/'],
    [2, 'Hidden page', 'https://antorm.dev/hidden'],
  ]);

  const none = breadcrumbList({site, home: '/', sidebarItems: null, permalink: '/x', title: 'X'});

  assert.equal(none.itemListElement.length, 2);
});

test('the home page describes ant as Go source code', () => {
  const data = softwareSourceCode({
    url: site,
    description: 'D',
    repo: 'https://github.com/skudra-go/ant',
  });

  assert.equal(data['@type'], 'SoftwareSourceCode');
  assert.equal(data.name, 'ant');
  assert.equal(data.description, 'D');
  assert.equal(data.codeRepository, 'https://github.com/skudra-go/ant');
  assert.equal(data.programmingLanguage, 'Go');
  assert.equal(data.url, site);
  assert.equal(data.author['@type'], 'Person');
  assert.equal(data.author.url, 'https://github.com/borderss');
});

test('the home page names the site', () => {
  assert.deepEqual(webSite({url: 'https://antorm.dev/'}), {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ant Go ORM',
    alternateName: ['ant ORM', 'ant', 'antorm.dev'],
    url: 'https://antorm.dev/',
  });
});

const article = (permalink, extra = {}) =>
  techArticle({site, home: '/', permalink, title: 'Joins', description: 'D', lastUpdatedAt: 1766275200000, ...extra});

test('a doc page is a TechArticle dated by its last commit', () => {
  assert.deepEqual(article('/queries/joins'), {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'Joins',
    description: 'D',
    url: 'https://antorm.dev/queries/joins',
    dateModified: '2025-12-21T00:00:00.000Z',
    author: {'@type': 'Person', name: 'Alberts Liepiņš', url: 'https://github.com/borderss'},
    publisher: {'@type': 'Person', name: 'Alberts Liepiņš', url: 'https://github.com/borderss'},
  });
});

test("a TechArticle's author and publisher are the home page's author", () => {
  const {author} = softwareSourceCode({url: site, description: 'D', repo: 'R'});

  assert.deepEqual(article('/why-ant').author, author);
  assert.deepEqual(article('/why-ant').publisher, author);
});

test("a folder's index page is a TechArticle at its canonical URL", () => {
  assert.equal(article('/transactions/').url, 'https://antorm.dev/transactions');
});

test('a page with no last-update time has no dateModified', () => {
  assert.equal('dateModified' in article('/why-ant', {lastUpdatedAt: undefined}), false);
});

test('the home page is not a TechArticle', () => {
  assert.equal(article('/'), null);
});
