import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useThemeConfig} from '@docusaurus/theme-common';
import {CodeBlockContextProvider, createCodeBlockMetadata} from '@docusaurus/theme-common/internal';
import CodeBlockLayout from '@theme/CodeBlock/Layout';

// The stock component with its own useWordWrap. The stock hook measures every block
// as soon as the page is live, which makes the browser lay out all of them, also those
// it had left for later: below the first screen of the home page, or in a closed
// CollapsibleCode.

// useWordWrap says whether a block's code is wider than the block, for the button that
// wraps it. The observer reports a block when it is first laid out, and again when its
// width changes or its tab opens.
function useWordWrap() {
  const codeBlockRef = useRef(null);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isCodeScrollable, setIsCodeScrollable] = useState(false);

  const measure = useCallback((block) => setIsCodeScrollable(block.scrollWidth > block.clientWidth), []);

  useEffect(() => {
    // The ref is empty already when the observer reports a block that was removed.
    const observer = new ResizeObserver(([{target}]) => measure(target));

    observer.observe(codeBlockRef.current);

    return () => observer.disconnect();
  }, [measure]);

  const toggle = useCallback(() => {
    const block = codeBlockRef.current;
    const {style} = block.querySelector('code');

    style.whiteSpace = isEnabled ? '' : 'pre-wrap';
    style.overflowWrap = isEnabled ? '' : 'anywhere';
    setIsEnabled(!isEnabled);
    measure(block); // it may keep its size, and the observer say nothing
  }, [isEnabled, measure]);

  return {codeBlockRef, isEnabled, isCodeScrollable, toggle};
}

export default function CodeBlockString(props) {
  const {prism} = useThemeConfig();
  const metadata = createCodeBlockMetadata({
    code: props.children,
    className: props.className,
    metastring: props.metastring,
    magicComments: prism.magicComments,
    defaultLanguage: prism.defaultLanguage,
    language: props.language,
    title: props.title,
    showLineNumbers: props.showLineNumbers,
  });

  return (
    <CodeBlockContextProvider metadata={metadata} wordWrap={useWordWrap()}>
      <CodeBlockLayout />
    </CodeBlockContextProvider>
  );
}
