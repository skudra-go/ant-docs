import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {softwareSourceCode, webSite} from '@site/src/structured-data.mjs';
import AntMark from './AntMark';
import StarOnGitHub from './StarOnGitHub';

// The home page's title in search results and shares. It replaces the usual
// "<page> | ant Go ORM", because "ant" alone can't be searched for.
const title = 'ant ORM: type-safe Go ORM, no code generation';

// The text under the title there. It replaces the description in the front matter
// of docs/index.mdx, which still describes ant in the JSON-LD and in index.md.
const description =
  'Misspell a column and go build fails, not production. Plain Go structs, no code generation. PostgreSQL, MySQL, MariaDB, SQLite and SQL Server.';

// What a reader checks before believing the two lines above it: short facts, each a
// link to its evidence.
const facts = [
  {to: '/reference/benchmarks', text: 'Faster than GORM, Bun and ent on large reads'},
  {
    to: '/reference/compatibility#how-ant-is-tested',
    text: 'One test suite on PostgreSQL, MySQL, MariaDB, SQLite and SQL Server',
  },
  {to: '/migrations/overview', text: 'Plain SQL migrations you own'},
];

export default function Hero() {
  const {siteConfig} = useDocusaurusContext();
  const {release, reference, repo} = siteConfig.customFields;
  const project = softwareSourceCode({
    url: siteConfig.url,
    description: useDoc().metadata.description,
    repo,
  });
  const site = webSite({url: siteConfig.url + siteConfig.baseUrl});

  return (
    <header className="hero-ant">
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <script type="application/ld+json">{JSON.stringify(project)}</script>
        <script type="application/ld+json">{JSON.stringify(site)}</script>
      </Head>
      <div className="hero-ant__mark">
        <AntMark watch size={72} />
      </div>
      <p className="hero-ant__status">
        <Link to={reference}>{release}</Link> · pre-1.0 ·{' '}
        <Link to="/blog/field-pointers-as-column-names#why-this-needed-go-127">Go 1.27+</Link>
      </p>
      <h1 className="hero-ant__title">Your Go compiler can check your SQL now.</h1>
      <p className="hero-ant__lede">
        Column names in strings fail in production. ant is a typed Go ORM that uses{' '}
        <Link to="/models/field-probes">field probes</Link> instead: your struct fields are the
        columns, so a typo or a wrong type fails <code>go build</code>. Plain structs, no code
        generation.
      </p>
      <ul className="hero-facts">
        {facts.map(({to, text}) => (
          <li key={to}>
            <Link to={to}>{text}</Link>
          </li>
        ))}
      </ul>
      <div className="hero-ant__actions">
        <Link className="ant-button ant-button--solid" to="/quick-start">
          Quick start
        </Link>
        <Link className="ant-button" to="/why-ant">
          Why ant
        </Link>
        <Link className="ant-button" to="/proof">
          Proof
        </Link>
        <StarOnGitHub />
      </div>
    </header>
  );
}

export function Routes({children}) {
  return <nav className="routes">{children}</nav>;
}

export function Route({to, title, children}) {
  return (
    <Link className="route" to={to}>
      <span className="route__title">{title}</span>
      <span className="route__text">{children}</span>
    </Link>
  );
}
