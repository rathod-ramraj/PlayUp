import { memo, useEffect, useState } from 'react';
import { useLiveUsers } from '../../hooks/useLiveUsers';

function isEmbeddedInIframe() {
  try {
    return window.self !== window.top;
  } catch (_) {
    return true;
  }
}

function checkFullscreen() {
  return !!(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    document.documentElement.classList.contains('is-fullscreen') ||
    document.documentElement.classList.contains('player-mobile-fs')
  );
}

function PlayerLiveBadge({ inNav = false }) {
  const countText = useLiveUsers();
  const [hidden, setHidden] = useState(() => !inNav && isEmbeddedInIframe() && !checkFullscreen());

  useEffect(() => {
    if (inNav) return undefined;
    const sync = () => {
      setHidden(isEmbeddedInIframe() && !checkFullscreen());
    };
    const evs = ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'];
    evs.forEach((ev) => document.addEventListener(ev, sync));
    return () => {
      evs.forEach((ev) => document.removeEventListener(ev, sync));
    };
  }, [inNav]);

  const blockEvent = (e) => {
    if (inNav) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <player-live-badge
      {...(inNav ? { 'in-nav': '' } : {})}
      style={hidden ? { display: 'none' } : undefined}
      onClick={blockEvent}
      onPointerDown={blockEvent}
      onMouseDown={blockEvent}
      onTouchStart={blockEvent}
    >
      <div
        className="player-live-count-badge"
        title="Live Views"
        onClick={blockEvent}
        onDoubleClick={blockEvent}
        onPointerDown={blockEvent}
        onMouseDown={blockEvent}
        onMouseUp={blockEvent}
        onTouchStart={blockEvent}
        onTouchEnd={blockEvent}
      >
        <svg
          className="player-live-eye-icon"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span id={inNav ? 'navLiveUsersCount' : 'playerLiveUsersCount'} className="player-live-count-num">
          {countText}
        </span>
      </div>
    </player-live-badge>
  );
}

export default memo(PlayerLiveBadge);
