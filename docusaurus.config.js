// @ts-check
const antPrism = require('./src/theme/prism-ant');

const api = require('./src/remark/api.json');
const apiLinks = require('./src/remark/api-links');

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

  url: process.env.DOCS_URL ?? 'https://skudra.net',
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
          blogTitle: 'ant blog',
          blogDescription: 'Design notes and releases for ant, a typed ORM for Go.',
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
        // lastmod is the date of each page's last commit. Google ignores changefreq
        // and priority, so they are left out.
        sitemap: {
          lastmod: 'date',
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
        id: 'release-v0-11-1',
        content:
          'ant <b>v0.11.1</b> is out: <a href="/blog/go-binary-size-methodbyname">smaller binaries</a>, and <a href="/testing#test-containers">tests can start their own database</a>. <a href="https://github.com/skudra-go/ant/releases/tag/v0.11.1">What changed</a>',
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
        links: [
          {label: 'Blog', to: '/blog'},
          {label: 'RSS', href: 'pathname:///blog/rss.xml'},
          {label: 'llms.txt', href: 'pathname:///llms.txt'},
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
        additionalLanguages: ['sql', 'bash', 'json', 'yaml', 'diff'],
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
