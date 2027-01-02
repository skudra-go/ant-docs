import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {usePluginData} from '@docusaurus/useGlobalData';
import ThemedImage from '@theme/ThemedImage';

// A project that runs on ant: its icon, its name, a row of facts and a line about
// it, on a background in its own colours.
//
//   <AppCard title="Magpie" to="https://..." icon="magpie.svg" tint="#3fc6cf" tile="#15191e" stats="Self-hosted" live>
//
//   What it does.
//
//   </AppCard>
//
// The opening tag is one line, so that src/plugins/llms.js can write the card as
// Markdown. `icon` is a file in static/img/built-with. `tint` and `tile` are
// colours from that icon: src/css/custom.css darkens the first until white text is
// readable on it, and the second goes behind the icon. `screenshot` names a pair of
// images there, <name>-light.webp and <name>-dark.webp, and makes the card a banner.
// `source` adds a link to the code, for a card that goes to the project's site.
// `live` puts the newest release and the stars of the repository first, as
// src/plugins/github-stats.js found them in this build.

export function AppGrid({children}) {
  return <div className="app-grid">{children}</div>;
}

function useLive(repository) {
  const {repos} = usePluginData('github-stats') ?? {};
  const {stars, release} = repos?.[repository] ?? {};

  return [stars && `${stars.toLocaleString('en-US')} stars`, release].filter(Boolean);
}

export default function AppCard({title, badge, to, source, icon, tint, tile, stats, live = false, screenshot, alt, children}) {
  const found = useLive((source ?? to).replace('https://github.com/', ''));
  const facts = [...(live ? found : []), ...stats.split(' · ')];
  const light = useBaseUrl(`/img/built-with/${screenshot}-light.webp`);
  const dark = useBaseUrl(`/img/built-with/${screenshot}-dark.webp`);

  return (
    <div className={clsx('app-card', screenshot && 'app-card--banner')} style={{'--app-tint': tint, '--app-tile': tile}}>
      <div className="app-card__icon">
        <img src={useBaseUrl(`/img/built-with/${icon}`)} alt="" width="260" height="260" loading="lazy" />
      </div>
      <div className="app-card__text">
        <h3 className="app-card__title">
          <Link className="app-card__link" to={to}>
            {title}
          </Link>
          {badge && <span className="app-card__badge">{badge}</span>}
        </h3>
        <ul className="app-card__stats">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <div className="app-card__body">{children}</div>
        {source && (
          <Link className="app-card__source" to={source}>
            Source<span className="sr-only"> of {title}</span> on GitHub
          </Link>
        )}
      </div>
      {screenshot && (
        <div className="app-card__screen">
          <ThemedImage sources={{light, dark}} alt={alt} width="480" height="550" loading="lazy" />
        </div>
      )}
    </div>
  );
}
