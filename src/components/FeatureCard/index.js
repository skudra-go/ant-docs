import React from 'react';
import Link from '@docusaurus/Link';

// Cards for the home page: a feature with the code it takes, or an example
// project. The title's link stretches over the whole card, and the code and any
// second link sit above it, so code can still be selected and copied.

export function FeatureGrid({children}) {
  return <div className="feature-grid">{children}</div>;
}

export default function FeatureCard({title, to, children}) {
  return (
    <div className="feature-card">
      <h3 className="feature-card__title">
        <Link className="feature-card__link" to={to}>
          {title}
        </Link>
      </h3>
      <div className="feature-card__body">{children}</div>
    </div>
  );
}

// A project in ant-examples: the title goes to its section on /examples, and
// "Source" to its folder on GitHub.
export function ProjectCard({title, to, source, children}) {
  return (
    <div className="feature-card feature-card--project">
      <h3 className="feature-card__title">
        <Link className="feature-card__link" to={to}>
          {title}
        </Link>
      </h3>
      <div className="feature-card__body">{children}</div>
      <Link className="feature-card__source" to={source}>
        Source<span className="sr-only"> of {title}</span> on GitHub
      </Link>
    </div>
  );
}
