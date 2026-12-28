import React from 'react';
import Head from '@docusaurus/Head';
import text from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2';
import code from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2';

// Root asks for the fonts of src/fonts.js, in the subset the pages are written in,
// along with the stylesheet. Without this a browser learns of them from the
// stylesheet, draws the page in a system font, then lays all of it out again when
// they arrive.
export default function Root({children}) {
  return (
    <>
      <Head>
        {[text, code].map((href) => (
          <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
      </Head>
      {children}
    </>
  );
}
