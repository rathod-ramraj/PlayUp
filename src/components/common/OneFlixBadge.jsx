import { useEffect, useState } from 'react';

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

export default function OneFlixBadge() {
  const [hidden, setHidden] = useState(() => isEmbeddedInIframe() && !checkFullscreen());
  const [imgSrc, setImgSrc] = useState('/public/oneflix-icon.png');

  useEffect(() => {
    const sync = () => {
      setHidden(isEmbeddedInIframe() && !checkFullscreen());
    };
    const evs = ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'];
    evs.forEach((ev) => document.addEventListener(ev, sync));
    return () => {
      evs.forEach((ev) => document.removeEventListener(ev, sync));
    };
  }, []);

  const stopProp = (e) => {
    e.stopPropagation();
  };

  return (
    <oneflix-badge style={hidden ? { display: 'none' } : undefined}>
      <a
        href="https://oneflixx.pages.dev/"
        target="_blank"
        rel="noopener noreferrer"
        className="oneflix-player-badge"
        aria-label="Visit OneFlix"
        onClick={stopProp}
        onDoubleClick={stopProp}
        onPointerDown={stopProp}
        onTouchStart={stopProp}
      >
        <img
          src={imgSrc}
          alt=""
          className="oneflix-badge-logo"
          width="20"
          height="20"
          onError={() => {
            if (!imgSrc.includes('https://oneflixx.pages.dev')) {
              setImgSrc('https://oneflixx.pages.dev/logo.png');
            }
          }}
        />
        <span className="oneflix-badge-name">ONEFLIX</span>
      </a>
    </oneflix-badge>
  );
}
