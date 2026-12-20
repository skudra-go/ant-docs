const api = require('./src/remark/api.json');

// The sidebar reads as a trail: groups, sections with an icon each, and pages as
// stops along a dashed line. Icons are CSS masks, named by className.
const group = (label) => ({type: 'html', value: label, className: 'sidebar-group', defaultStyle: true});
const page = (id, icon) => ({type: 'doc', id, className: `nav-icon nav-icon--${icon}`});
const section = (label, icon, items) => ({
  type: 'category',
  label,
  collapsed: true,
  className: `nav-icon nav-icon--${icon}`,
  items,
});

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docs: [
    group('Start'),
    page('index', 'home'),
    page('quick-start', 'bolt'),
    page('concepts', 'bulb'),
    page('why-ant', 'layers'),
    page('choose-your-path', 'signpost'),

    group('Guides'),
    section('Build an app', 'layers', [
      'app/index',
      'app/project-structure',
      'app/session-per-request',
      'app/errors-to-http',
      'app/list-endpoints',
      'app/current-user',
      'app/many-to-many',
      'app/optimistic-concurrency',
      'app/background-jobs',
      'app/testing-handlers',
      'app/migrations-on-deploy',
    ]),
    section('Switch or compare', 'compass', [
      'guides/migrating-from-gorm',
      'guides/migrating-from-ent',
      'guides/migrating-from-sqlc',
      'guides/migrating-from-bun',
      'guides/migrating-from-sqlx',
      'guides/ant-vs-gorm-ent-sqlc',
      'guides/type-safe-sql-in-go',
      'guides/migrations-in-go',
      'guides/uuid-primary-keys',
      'guides/existing-database',
    ]),
    section('Recipes', 'book', [
      'recipes/multi-tenancy',
      'recipes/auditing',
      'recipes/encrypted-fields',
      'recipes/partitioned-tables',
      'recipes/several-databases',
      'recipes/commit-failures',
    ]),
    page('examples', 'folder'),

    group('Using ant'),
    section('Models', 'box', [
      'models/defining-models',
      'models/field-probes',
      'models/keys',
      'models/nullable-and-defaults',
      'models/field-roles',
      'models/configure',
      'models/embedded-and-mixins',
      'models/shared-tables-and-views',
      'models/custom-types',
    ]),
    section('Queries', 'search', [
      'queries/conditions',
      'queries/reading-rows',
      'queries/ordering-and-paging',
      'queries/aggregates-and-grouping',
      'queries/expressions',
      'queries/projections',
      'queries/joins',
      'queries/subqueries-and-sets',
      'queries/window-functions',
      'queries/composing',
      'queries/json',
      'queries/raw-sql',
      'queries/locks-and-hints',
    ]),
    section('Relations', 'link', [
      'relations/declaring',
      'relations/loading',
      'relations/filtering',
      'relations/many-to-many',
      'relations/advanced',
    ]),
    section('Writing', 'pen', [
      'writing/insert',
      'writing/update-and-delete',
      'writing/upsert-and-merge',
      'writing/bulk',
      'writing/from-a-request',
    ]),
    section('Change tracking', 'eye', [
      'tracking/save-changes',
      'tracking/sessions',
      'tracking/changing-relations',
      'tracking/entity-states',
    ]),
    section('Transactions', 'swap', [
      'transactions/transactions',
      'transactions/retries',
      'transactions/connections',
    ]),
    section('Lifecycle', 'cycle', [
      'lifecycle/hooks-and-observers',
      'lifecycle/validation',
      'lifecycle/timestamps',
      'lifecycle/soft-deletes',
      'lifecycle/global-filters',
      'lifecycle/optimistic-concurrency',
    ]),

    group('Migrations and testing'),
    section('Migrations', 'layers', [
      'migrations/overview',
      'migrations/models-to-tables',
      'migrations/generated-sql',
      'migrations/hand-written',
      'migrations/deploying',
      'migrations/teams',
      'migrations/adopting',
      'migrations/configuration',
      'migrations/custom-dialect',
      'migrations/commands',
      'migrations/troubleshooting',
    ]),
    page('testing', 'flask'),
    section('Tooling', 'wrench', [
      'tooling/inspecting-queries',
      'tooling/logging',
      'tooling/interceptors',
      'tooling/diagnostics',
      'tooling/errors',
      'tooling/metrics-and-tracing',
      'tooling/antvet',
      'tooling/ai-assistants',
    ]),
    page('production-checklist', 'list'),

    group('Reference'),
    page('features', 'grid'),
    page('mistakes-ant-catches', 'eye'),
    section('Databases and API', 'list', [
      {type: 'link', label: 'API on pkg.go.dev', href: api.packages.ant.url},
      'reference/databases',
      'reference/benchmarks',
      'reference/compatibility',
      'reference/security',
    ]),
  ],
};

module.exports = sidebars;
