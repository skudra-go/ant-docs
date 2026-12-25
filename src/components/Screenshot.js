import React from 'react';
import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

// A screenshot in both themes: static/img/<name>-light.webp and <name>-dark.webp, taken
// at twice the size they show at. The width and height keep the page from moving
// while they load.
export default function Screenshot({name, alt, width, height}) {
  const light = useBaseUrl(`/img/${name}-light.webp`);
  const dark = useBaseUrl(`/img/${name}-dark.webp`);

  return (
    <ThemedImage
      className="screenshot"
      sources={{light, dark}}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
    />
  );
}
