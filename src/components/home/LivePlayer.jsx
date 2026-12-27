import { memo, useState } from 'react';
import OneFlixBadge from '../common/OneFlixBadge';
import PlayerLiveBadge from '../common/PlayerLiveBadge';
import { ResponsiveGlassButton as GlassButton } from '../common/ResponsiveGlass';

function LivePlayer({
  playerWrapRef,
  playerRatioRef,
  currentTitle,
  currentSub,
  currentLogo,
  phState,
  errorVisible,
  isMobileFs,
  fsExitVisible,
  serverStripServers,
  activeServerId,
  onSelectServer,
  onReload,
  onToggleFullscreen,
  onExitMobileFs,
  onSmoothScroll,
}) {
  const [logoSrc, setLogoSrc] = useState(null);
  const displayLogo = logoSrc || currentLogo || '/public/favicon.png';

  return (
    <div className={`player-wrap${isMobileFs ? ' is-mobile-fs' : ''}`} id="player" ref={playerWrapRef}>
      <div className="player-card">
        <div className="player-bar">
          <div className="player-info">
            <div className="ch-icon">
              <img
                src={displayLogo}
                alt="PlayUp Free Live Cricket Logo"
                onError={() => setLogoSrc('/public/favicon.png')}
              />
            </div>
            <div className="player-info-text">
              <div className="ch-name-row">
                <span className="ch-live-dot" aria-hidden="true" />
                <div className="ch-name" id="curName">
                  {currentTitle}
                </div>
              </div>
              <div className="ch-meta" id="curMeta">
                {currentSub}
              </div>
            </div>
          </div>
          <div className="player-actions">
            <GlassButton
              size="sm"
              className="btn btn-ghost btn-sm player-fs-btn"
              id="playerFsBtn"
              aria-label="Toggle full screen"
              title="Full Screen"
              onClick={onToggleFullscreen}
            >
              <svg
                className="player-fs-icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 3H5a2 2 0 0 0-2 2v4" />
                <path d="M15 3h4a2 2 0 0 1 2 2v4" />
                <path d="M9 21H5a2 2 0 0 1-2-2v-4" />
                <path d="M15 21h4a2 2 0 0 0 2-2v-4" />
              </svg>
            </GlassButton>
            <GlassButton
              size="sm"
              className="btn btn-ghost btn-sm player-reload-btn"
              icon={
                <svg
                  className="player-reload-icon"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                  <polyline points="21 3 21 8 16 8" />
                </svg>
              }
              iconPosition="start"
              onClick={onReload}
              aria-label="Reload stream"
              title="Reload Stream"
            >
              <span className="reload-label">Reload</span>
            </GlassButton>
          </div>
        </div>

        <div
          className="player-ratio"
          id="playerRatio"
          ref={playerRatioRef}
          onDoubleClick={onToggleFullscreen}
        >
          <OneFlixBadge />
          <PlayerLiveBadge />
          <div className="player-ph" id="playerPh" style={{ display: phState.visible ? '' : 'none' }}>
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="rgba(255,255,255,.15)"
              aria-hidden="true"
              style={{ display: phState.showSpinner ? 'none' : '' }}
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span
              style={{
                fontSize: 13,
                color: 'var(--text-2)',
                maxWidth: 280,
                textAlign: 'center',
                lineHeight: 1.5,
              }}
            >
              {phState.message}
            </span>
          </div>

          <button
            type="button"
            id="playerFsExit"
            className={`player-fs-exit${fsExitVisible ? ' is-visible' : ''}`}
            aria-label="Exit full screen"
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onExitMobileFs();
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Server Selector Strip */}
        <div
          className="server-strip"
          id="serverStrip"
          style={{ display: serverStripServers && serverStripServers.length > 0 ? 'flex' : 'none' }}
        >
          <span className="server-strip-label">Servers:</span>
          <div className="server-pills" id="serverPills">
            {serverStripServers.map((s) => {
              const isActive = activeServerId === s.streamId;
              return (
                <GlassButton
                  key={s.streamId}
                  size="sm"
                  className={`ch-btn${isActive ? ' active' : ''}`}
                  data-id={s.streamId}
                  aria-pressed={isActive ? 'true' : 'false'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectServer(s);
                  }}
                >
                  <span>{s.label}</span>
                  <span className="tag-badge">{s.tag || 'HD • DRM'}</span>
                </GlassButton>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="error-box"
        id="errorBox"
        style={{
          display: errorVisible ? 'block' : 'none',
          marginTop: 12,
          padding: '12px 16px',
          borderRadius: 'var(--r-md, 12px)',
          background: 'rgba(255,0,0,0.12)',
          border: '1px solid rgba(255,0,0,0.3)',
          color: '#ff8080',
          fontSize: 14,
          textAlign: 'center',
        }}
      >
        ⚠ Invalid or unavailable stream ID. Please check the link.
      </div>

      <div
        className="player-note-banner"
        style={{
          marginTop: 12,
          padding: '10px 16px',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid var(--glass-border-2)',
          borderRadius: 'var(--r-md, 12px)',
          fontSize: 13,
          lineHeight: 1.5,
          color: 'var(--text-2)',
          textAlign: 'center',
        }}
      >
        <span>
          <span
            style={{
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              verticalAlign: 'text-bottom',
              marginRight: 4,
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
              style={{ color: '#ffffff', flexShrink: 0 }}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <strong>Note:</strong>
          </span>
          <span className="player-note-desktop">
            🤡 If one channel doesn&apos;t work, SWITCH IT! If you still can&apos;t figure it out, maybe explore the
            website before blaming the player. The{' '}
            <a
              href="#live-matches"
              onClick={(e) => {
                if (onSmoothScroll) {
                  e.preventDefault();
                  onSmoothScroll('#live-matches');
                }
              }}
              style={{
                color: 'var(--text-1)',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: 2,
              }}
            >
              Live Matches section
            </a>{' '}
            is literally right below. USE YOUR BRAIN! 😂
          </span>
          <span className="player-note-mobile">
            🤡 Channel not working? SWITCH IT! Can&apos;t find matches? SCROLL DOWN! The{' '}
            <a
              href="#live-matches"
              onClick={(e) => {
                if (onSmoothScroll) {
                  e.preventDefault();
                  onSmoothScroll('#live-matches');
                }
              }}
              style={{
                color: 'var(--text-1)',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: 2,
              }}
            >
              Live Matches section
            </a>{' '}
            isn&apos;t hiding from you. 😂
          </span>
        </span>
      </div>
    </div>
  );
}

export default memo(LivePlayer);
