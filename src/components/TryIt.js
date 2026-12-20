import React from 'react';
import Link from '@docusaurus/Link';

// TryIt ends a section of a post with two ways to see it work: the demo on the home
// page, opened at one scenario, and the hello example.
//
//   <TryIt demo="compile">Break the query and read the compiler error</TryIt>
export default function TryIt({demo, children}) {
  return (
    <aside className="try-it">
      <p>
        <Link to={`/#demo-${demo}`}>{children}</Link> in the interactive demo, or run ant on your machine. It needs only Go
        1.27:
      </p>
      <code>go run github.com/skudra-go/ant-examples/examples/hello@latest</code>
    </aside>
  );
}
