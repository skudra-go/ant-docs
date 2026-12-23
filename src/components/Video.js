import React, {useState} from 'react';
import Link from '@docusaurus/Link';

// Videos about ant on YouTube. Neither form asks YouTube for anything until the
// reader does: the card is a link, and the player loads its iframe on a click.

function Play() {
  return (
    <svg className="play" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" />
      <path d="M19 15.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 19 15.5Z" />
    </svg>
  );
}

// A link to the video: its title, who made it, and a line from its description.
export function VideoCard({id, title, by, children}) {
  return (
    <Link className="video-card" to={`https://www.youtube.com/watch?v=${id}`}>
      <Play />
      <span className="video-card__body">
        <span className="video-card__title">{title}</span>
        <span className="video-card__text">{children}</span>
        <span className="video-card__by">{by}</span>
      </span>
    </Link>
  );
}

export default function Video({id, title, by}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="video-player">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title}, by ${by}`}>
          <Play />
          <span className="video-player__title">{title}</span>
          <span className="video-player__by">{by} on YouTube</span>
        </button>
      )}
    </div>
  );
}
