import React from 'react';
import Head from '@docusaurus/Head';

// Wraps a page that only lists other pages, such as a blog tag, an author or the
// search results, so that search engines index the pages it lists instead. The
// sitemap leaves these pages out too (ignorePatterns in docusaurus.config.js).
export default function noIndex(Page) {
  return function NoIndexPage(props) {
    return (
      <>
        <Page {...props} />
        <Head>
          <meta name="robots" content="noindex" />
        </Head>
      </>
    );
  };
}
