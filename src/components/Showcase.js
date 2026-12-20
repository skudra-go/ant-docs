import React from 'react';
import video from '@site/src/media/ant-showcase.mp4';

// Showcase is the video tour, folded away under the demo. Nothing loads until it is
// played.
export default function Showcase() {
  return (
    <details className="video">
      <summary>Watch the 3-minute video instead</summary>
      <video
        className="showcase"
        src={video}
        controls
        muted
        playsInline
        preload="none"
        aria-label="ant in an editor: completion, compile errors, the SQL it runs, and SaveChanges"
      />
    </details>
  );
}
