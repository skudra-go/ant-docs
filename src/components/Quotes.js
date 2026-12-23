import React from 'react';
import Link from '@docusaurus/Link';

// What people said about ant, word for word. A quote is one line in the MDX, as
// a Route is, so that src/plugins/llms.js can write it as Markdown:
//
//   <Quote by="An ent user on r/golang, Dec 2026" where="Read the thread" href="https://...">...</Quote>
//
// `where` is the text of the link to the source. A quote from a place with no
// public page, such as a Slack, has neither it nor `href`.

export function Quotes({children}) {
  return <div className="quotes">{children}</div>;
}

export function Quote({by, where, href, children}) {
  return (
    <figure className="quote">
      <blockquote className="quote__text">{children}</blockquote>
      <figcaption className="quote__source">
        <span>{by}</span>
        {href && <Link to={href}>{where}</Link>}
      </figcaption>
    </figure>
  );
}
