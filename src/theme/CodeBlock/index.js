import React from 'react';
import CodeBlock from '@theme-original/CodeBlock';
import StringContent from '@theme/CodeBlock/Content/String';
import MarkedCode from '@site/src/components/MarkedCode';

export default function CodeBlockWrapper(props) {
  // A fence with "marks" in its info string underlines parts of a line, which the
  // stock block cannot do: it only knows whole lines.
  if (props.metastring?.split(/\s+/).includes('marks')) {
    return <MarkedCode {...props} />;
  }

  // The stock block draws itself a second time once the page is live, because the
  // colours in the HTML are those of the light mode. Here both modes have the same
  // (prism.theme and prism.darkTheme in docusaurus.config.js), so a block of text
  // keeps what the HTML has.
  if (typeof props.children === 'string') {
    return <StringContent {...props} />;
  }

  return <CodeBlock {...props} />;
}
