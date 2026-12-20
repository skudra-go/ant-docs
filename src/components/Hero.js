import React, {useRef, useState} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {softwareSourceCode} from '@site/src/structured-data.mjs';
import AntMark from './AntMark';
import StarOnGitHub from './StarOnGitHub';

// The first command a visitor can copy is one that shows ant working, with no project
// and no database. The second adds it to a module.
const commands = [
  {
    id: 'try',
    label: 'Try in 30s',
    command: 'go run github.com/skudra-go/ant-examples/examples/hello@latest',
    output: ['Created Alice', 'Alice is 30 and has 2 posts', 'Happy birthday, Alice'],
    note: 'Saves, loads and updates a user on SQLite. No project, no Docker, only Go 1.27.',
  },
  {
    id: 'install',
    label: 'Install',
    command: 'go get github.com/skudra-go/ant',
    note: 'Run it in your module, then add the driver for your database.',
  },
];

// The home page's title in search results and shares. It replaces the usual
// "<page> | ant Go ORM", because "ant" alone can't be searched for.
const title = 'ant: a typed Go ORM with compile-checked queries and no codegen';

function Start() {
  const [current, setCurrent] = useState(commands[0].id);
  const [copied, setCopied] = useState(false);
  const tabs = useRef({});
  const {command, output, note} = commands.find((c) => c.id === current);

  const select = (id) => {
    setCurrent(id);
    setCopied(false);
  };

  const copy = () => {
    navigator.clipboard?.writeText(command).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  // With two tabs, every arrow goes to the other one.
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const other = commands.find((c) => c.id !== current).id;

      event.preventDefault();
      select(other);
      tabs.current[other].focus();
    }
  };

  return (
    <div className="hero-start">
      <div className="hero-start__tabs" role="tablist" aria-label="Get ant" onKeyDown={onKeyDown}>
        {commands.map((c) => (
          <button
            key={c.id}
            id={`start-${c.id}`}
            ref={(node) => {
              tabs.current[c.id] = node;
            }}
            type="button"
            role="tab"
            aria-selected={c.id === current}
            aria-controls="start-panel"
            tabIndex={c.id === current ? 0 : -1}
            onClick={() => select(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div id="start-panel" role="tabpanel" aria-labelledby={`start-${current}`}>
        <div className="hero-start__command">
          <code>
            <span className="hero-start__prompt" aria-hidden="true">
              $
            </span>
            {command}
          </code>
          <button type="button" onClick={copy} aria-label="Copy the command">
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        {output && <pre className="hero-start__output">{output.join('\n')}</pre>}
        <p className="hero-start__note">{note}</p>
      </div>
    </div>
  );
}

// Facts answers what a Go developer asks before trying an ORM.
function Facts() {
  return (
    <ul className="hero-facts">
      <li>
        <Link to="/concepts#models-are-plain-structs">No codegen</Link>
        <span>Your own structs, and nothing to regenerate</span>
      </li>
      <li>
        <Link to="/queries/raw-sql">Plain SQL when you want it</Link>
        <span>Migrations are .sql files, and database/sql is underneath</span>
      </li>
      <li>
        <Link to="/blog/field-pointers-as-column-names#why-this-needed-go-127">Why Go 1.27+?</Link>
        <span>Typed query chains need its generic methods</span>
      </li>
    </ul>
  );
}

export default function Hero() {
  const {siteConfig} = useDocusaurusContext();
  const {release, reference, repo} = siteConfig.customFields;
  const project = softwareSourceCode({
    url: siteConfig.url,
    description: useDoc().metadata.description,
    repo,
  });

  return (
    <header className="hero-ant">
      <Head>
        <title>{title}</title>
        <meta property="og:title" content={title} />
        <script type="application/ld+json">{JSON.stringify(project)}</script>
      </Head>
      <div className="hero-ant__mark">
        <AntMark watch size={72} />
      </div>
      <p className="hero-ant__status">
        <Link to={reference}>{release}</Link> · pre-1.0 · Go 1.27+
      </p>
      <h1 className="hero-ant__title">Compile-time checked columns without code generation.</h1>
      <p className="hero-ant__lede">
        Type-safe queries like ent and sqlc, with plain Go structs and no code generation.
        Built on database/sql, for PostgreSQL, MySQL, MariaDB, SQLite and SQL Server.
      </p>
      <Start />
      <div className="hero-ant__actions">
        <Link className="ant-button ant-button--solid" to="/quick-start">
          Quick start
        </Link>
        <Link className="ant-button" to="/why-ant">
          Why ant
        </Link>
        <StarOnGitHub />
      </div>
      <Facts />
      <p className="hero-ant__badges">
        <a href="https://codecov.io/gh/skudra-go/ant">
          <img src="https://codecov.io/gh/skudra-go/ant/graph/badge.svg" alt="Coverage" />
        </a>
      </p>
    </header>
  );
}

export function Descriptors({children}) {
  return <div className="descriptors">{children}</div>;
}

export function Descriptor({title, children}) {
  return (
    <div className="descriptor">
      <h3 className="descriptor__title">{title}</h3>
      <p>{children}</p>
    </div>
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
