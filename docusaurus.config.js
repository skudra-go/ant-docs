// @ts-check
const antPrism = require('./src/theme/prism-ant');

const api = require('./src/remark/api.json');
const apiLinks = require('./src/remark/api-links');
const htmlTemplate = require('./src/html-template');

const repo = 'https://github.com/skudra-go/ant';

// The release the docs are checked against, as tools/doccheck/go.mod names it, and
// its reference on pkg.go.dev.
const release = api.version;
const reference = api.packages.ant.url;

/** @type {import('@docusaurus/types').Config} */
const config = {
  // The suffix of every page title: "Joins | ant Go ORM". "ant" alone can't be
  // searched for.
  title: 'ant Go ORM',
  tagline: 'A Go ORM with plain structs, compiler-checked queries, and no code generation',
  favicon: 'img/favicon.svg',

  url: process.env.DOCS_URL ?? 'https://antorm.dev',
  baseUrl: process.env.DOCS_BASE_URL ?? '/',
  organizationName: 'skudra-go',
  projectName: 'ant-docs',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  ssrTemplate: htmlTemplate,

  clientModules: ['./src/fonts.js', './src/api-cards.js'],

  customFields: {
    release,
    reference,
    repo,
  },

  // assets/ holds the logo and favicon sources, served beside static/.
  staticDirectories: ['static', 'assets'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          breadcrumbs: false,
          remarkPlugins: [apiLinks],
          // The date of each page's last commit, for the sitemap's <lastmod> and
          // the TechArticle data (src/theme/DocItem/Metadata). CI checks out the
          // full history, or every page would carry the deploy commit's date.
          showLastUpdateTime: true,
          editUrl: 'https://github.com/skudra-go/ant-docs/edit/main/',
        },
        blog: {
          routeBasePath: 'blog',
          path: 'blog',
          blogTitle: 'The ant blog: Go, SQL and ORMs',
          blogDescription:
            'Go and SQL in practice: pagination, IN clauses, context deadlines, migrations and ORM benchmarks, with notes on how ant, a typed Go ORM, is designed.',
          blogSidebarTitle: 'All posts',
          blogSidebarCount: 'ALL',
          postsPerPage: 10,
          showReadingTime: true,
          showLastUpdateTime: true,
          editUrl: 'https://github.com/skudra-go/ant-docs/edit/main/',
          authorsMapPath: 'authors.yml',
          tags: 'tags.yml',
          onInlineAuthors: 'throw',
          onInlineTags: 'throw',
          onUntruncatedBlogPosts: 'throw',
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
            title: 'ant blog',
            description: 'Design notes and releases for ant, a typed ORM for Go.',
            copyright: `Copyright © ${new Date().getFullYear()} the ant authors`,
          },
        },
        pages: false,
        // Lists of posts by tag, author or date, and the search results page, add
        // nothing a search engine needs, and carry a noindex tag
        // (src/components/noIndex.js).
        // lastmod is the time of each page's last commit. A date alone would hide a
        // second change on one day from tools/indexnow.mjs. Google ignores changefreq
        // and priority, so they are left out.
        sitemap: {
          lastmod: 'datetime',
          changefreq: null,
          priority: null,
          ignorePatterns: [
            '/blog/archive',
            '/blog/authors',
            '/blog/authors/**',
            // The blog's older lists, which repeat the title of the first.
            '/blog/page/**',
            '/blog/tags',
            '/blog/tags/**',
            '/search',
          ],
        },
        theme: {
          customCss: ['./src/css/custom.css', './src/css/demo.css', './src/css/playground.css'],
        },
      }),
    ],
  ],

  plugins: [
    './src/plugins/small-prism',
    './src/plugins/react-chunk',
    './src/plugins/github-stats',
    [
      './src/plugins/llms',
      {
        title: 'ant',
        summary:
          'ant is a Go ORM. Models are plain structs, columns are field pointers that the compiler checks, and there is no code generation.',
      },
    ],
  ],

  themes: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      /** @type {import('@easyops-cn/docusaurus-search-local').PluginOptions} */
      ({
        hashed: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: '/',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchBarShortcutKeymap: 'mod+k',
        ignoreCssSelectors: ['.api-card', '.playground'],
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      // The social card shown when any page is shared. Blog posts set their own.
      // static/img/social-card.svg is its source, in the blog cards' design.
      image: 'img/social-card.png',
      metadata: [
        {
          name: 'description',
          content:
            'ant is a Go ORM. Models are plain structs, queries are checked by the compiler, and there is no code generation step.',
        },
      ],
      // A new id per release, so a reader who closed the last bar sees this one.
      // Its colours are in src/css/custom.css, so it follows dark mode.
      announcementBar: {
        id: 'release-v0-19-1',
        content:
          'ant <b>v0.19.1</b> is out: <a href="/app/project-structure#build-time">your app builds faster again</a>, and <a href="/reference/compatibility#v0191">decimals and deletes are fixed</a>. On v0.17.0 or older? <a href="/reference/compatibility#v0171">Update for the fixes to saves that lost data</a>.',
        isCloseable: true,
      },
      colorMode: {
        defaultMode: 'light',
        respectPrefersColorScheme: true,
      },
      docs: {
        sidebar: {
          autoCollapseCategories: false,
        },
      },
      navbar: {
        title: '',
        logo: {
          alt: 'ant',
          src: 'img/logo.svg',
          srcDark: 'img/logo-dark.svg',
          width: 62,
          height: 32,
        },
        items: [
          {to: '/quick-start', label: 'Quick start', position: 'left'},
          {to: '/playground', label: 'Playground', position: 'left'},
          {to: '/why-ant', label: 'Why ant', position: 'left'},
          {to: '/queries/conditions', label: 'Queries', position: 'left', className: 'navbar-roomy'},
          {to: '/migrations/overview', label: 'Migrations', position: 'left', className: 'navbar-roomy'},
          {to: '/blog', label: 'Blog', position: 'right'},
          {href: reference, label: 'API', position: 'right'},
          {to: '/examples', label: 'Examples', position: 'right'},
          {type: 'custom-star', position: 'right'},
        ],
      },
      footer: {
        style: 'light',
        // The pages people search for, linked from every page. The sidebar writes
        // only the open section's links into the HTML, so without these a search
        // engine finds most pages through one or two others.
        links: [
          {
            title: 'Start',
            items: [
              {label: 'Quick start', to: '/quick-start'},
              {label: 'Example projects', to: '/examples'},
              {label: 'All features', to: '/features'},
              {label: 'Why ant', to: '/why-ant'},
              {label: 'Databases', to: '/reference/databases'},
              {label: 'AI assistants', to: '/tooling/ai-assistants'},
            ],
          },
          {
            title: 'Compare and switch',
            items: [
              {label: 'GORM vs ent vs sqlc vs Bun', to: '/guides/ant-vs-gorm-ent-sqlc'},
              {label: 'GORM alternatives', to: '/guides/gorm-alternatives'},
              {label: 'Go ORM benchmarks', to: '/reference/benchmarks'},
              {label: 'Migrate from GORM', to: '/guides/migrating-from-gorm'},
              {label: 'Migrate from ent', to: '/guides/migrating-from-ent'},
              {label: 'Migrate from sqlc', to: '/guides/migrating-from-sqlc'},
              {label: 'Migrate from sqlx', to: '/guides/migrating-from-sqlx'},
            ],
          },
          {
            title: 'Queries and writes',
            items: [
              {label: 'Type-safe SQL in Go', to: '/guides/type-safe-sql-in-go'},
              {label: 'Type-safe column names', to: '/models/field-probes'},
              {label: 'Keyset pagination', to: '/queries/ordering-and-paging'},
              {label: 'Raw SQL into structs', to: '/queries/raw-sql'},
              {label: 'Window functions', to: '/queries/window-functions'},
              {label: 'Bulk insert', to: '/writing/bulk'},
              {label: 'Fix N+1 queries', to: '/guides/n-plus-one-queries-go'},
            ],
          },
          {
            title: 'In production',
            items: [
              {label: 'Migrations in Go', to: '/guides/migrations-in-go'},
              {label: 'Migrations in a team', to: '/migrations/teams'},
              {label: 'Multi-tenancy', to: '/recipes/multi-tenancy'},
              {label: 'Global query filters', to: '/lifecycle/global-filters'},
              {label: 'Retry after a deadlock', to: '/transactions/retries'},
              {label: 'Connection pools', to: '/transactions/connections'},
              {label: 'antvet linter', to: '/tooling/antvet'},
            ],
          },
          {
            title: 'More',
            items: [
              {label: 'Blog', to: '/blog'},
              {label: 'GitHub', href: repo},
              {label: 'API reference', href: reference},
              {label: 'RSS', href: 'pathname:///blog/rss.xml'},
              {label: 'llms.txt', href: 'pathname:///llms.txt'},
            ],
          },
        ],
        copyright: 'ant is open source under the MIT License.',
      },
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 2,
      },
      prism: {
        theme: antPrism,
        darkTheme: antPrism,
        additionalLanguages: ['sql', 'bash', 'json', 'yaml', 'diff', 'csharp'],
        // The first entry is what a {3-5} range in a fence's metastring applies.
        magicComments: [
          {
            className: 'code-spot',
            line: 'spot-next-line',
            block: {start: 'spot-start', end: 'spot-end'},
          },
        ],
      },
    }),
};

module.exports = config;
