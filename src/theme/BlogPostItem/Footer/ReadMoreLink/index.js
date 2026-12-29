import React from 'react';
import Link from '@docusaurus/Link';

// The stock link says "Read more", which tells neither a search engine nor someone who
// moves from link to link what it opens.
export default function ReadMoreLink({blogPostTitle, ...props}) {
  return (
    <Link aria-label={`Read the post: ${blogPostTitle}`} {...props}>
      <b>Read the post</b>
    </Link>
  );
}
