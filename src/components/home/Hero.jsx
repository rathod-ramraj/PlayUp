export default function Hero({ onSmoothScroll }) {
  return (
    <div className="hero-outer">
      <div className="hero anim-fade-up">
        <div className="hero-badge" role="note">
          <span className="hero-badge-tag">Live</span>
          <span className="hero-badge-msg">Free Live Sports · HD Streams</span>
        </div>
        <h1 className="anim-fade-up-1">
          PlayUp Free Sports
          <br />
          <span className="g">Watch Live Sports &amp; Matches</span>
        </h1>
        <p className="anim-fade-up-2 hero-lead">
          Watch free live cricket, football, and world sports matches on PlayUp. Stream live sports channels and
          tournaments instantly.
        </p>
        <div className="hero-cta-row anim-fade-up-3">
          <a
            href="#player"
            className="btn btn-primary"
            onClick={(e) => {
              if (onSmoothScroll) {
                e.preventDefault();
                onSmoothScroll('#player');
              }
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Watch live now
          </a>
          <a
            href="#live-matches"
            className="btn btn-secondary-outline"
            onClick={(e) => {
              if (onSmoothScroll) {
                e.preventDefault();
                onSmoothScroll('#live-matches');
              }
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
            </svg>
            Live Matches
          </a>
        </div>
      </div>
    </div>
  );
}
