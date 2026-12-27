import { memo, useMemo, useRef } from 'react';
import {
  extractRawMatchArray,
  parseCarouselMatch,
  sortNormalizedMatches,
} from '../../services/sportsApi';
import {
  ResponsiveGlassButton as GlassButton,
  ResponsiveGlassCard as GlassCard,
} from '../common/ResponsiveGlass';

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

const CompactMatchCard = memo(function CompactMatchCard({
  m,
  category,
  matchKey,
  isSelected,
  playupMode,
  onPlayMatch,
}) {
  const raw = m._raw || {};
  const leagueText = m.tournamentName || raw.league || category;
  const leagueLogo = m.tournamentLogo && !m.tournamentLogo.includes('favicon.png') ? m.tournamentLogo : '';
  const fallbackLogo = m.flagA && !m.flagA.includes('favicon.png') ? m.flagA : '';
  const miniThumbSrc = m.posterUrl || leagueLogo || fallbackLogo;
  const hasTeams = Boolean(m.teamA || m.teamB);
  const statusNote = [raw.status_note, raw.match_type, raw.venue]
    .filter((v) => typeof v === 'string' && v.trim())
    .find((v) => v.trim().toLowerCase() !== (m.matchTitle || '').toLowerCase());
  const canPlay = playupMode ? m.servers.length > 0 : m.isLive && m.servers.length > 0;

  return (
    <GlassCard
      className={`willow-card match-glass-card${m.isLive ? ' is-live' : m.isEnded ? ' is-ended' : ' is-upcoming'}${
        isSelected ? ' is-selected' : ''
      }`}
      onClick={() => {
        if (canPlay) onPlayMatch(m, matchKey);
      }}
    >
      <div className="willow-card-top">
        <div className="willow-card-league">
          {leagueLogo && (
            <img
              className="willow-card-league-logo"
              src={leagueLogo}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <span className="willow-card-league-name">{leagueText}</span>
        </div>

        <div
          className={`willow-card-badge ${
            m.isLive ? 'is-live' : m.isEnded ? 'is-ended' : 'is-upcoming'
          }`}
        >
          {m.isLive ? (
            <>
              <span
                className="live-dot"
                style={playupMode ? undefined : { background: '#fff', boxShadow: 'none' }}
              />{' '}
              LIVE
            </>
          ) : m.isEnded ? (
            'ENDED'
          ) : (
            'UPCOMING'
          )}
        </div>
      </div>

      {hasTeams && (
        <div className="willow-card-teams">
          <div className="willow-card-team">
            <img
              className="willow-card-flag"
              src={m.flagA}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/public/favicon.png';
              }}
            />
            <span className="willow-card-team-name">{m.teamA || 'Team 1'}</span>
          </div>
          <span className="willow-card-vs">VS</span>
          <div className="willow-card-team is-right">
            <span className="willow-card-team-name">{m.teamB || 'Team 2'}</span>
            <img
              className="willow-card-flag"
              src={m.flagB}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/public/favicon.png';
              }}
            />
          </div>
        </div>
      )}

      <div className="willow-card-main">
        {!hasTeams && miniThumbSrc && (
          <img
            className={`willow-card-mini-thumb ${m.posterUrl ? 'is-poster' : 'is-logo'}`}
            src={miniThumbSrc}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div className="willow-card-title-group">
          <div className="willow-card-title">{m.matchTitle}</div>
          {(m.timeStr || statusNote) && (
            <div className="willow-card-meta">
              {m.timeStr && (
                <span className="willow-card-time-inline">
                  <svg
                    viewBox="0 0 24 24"
                    width="11"
                    height="11"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15 14" />
                  </svg>
                  {m.timeStr}
                </span>
              )}
              {statusNote && <span>{m.timeStr ? `• ${statusNote}` : statusNote}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="willow-card-footer">
        {canPlay ? (
          <>
            <span className="willow-card-servers-count">
              {m.isLive && (
                <span
                  className="live-dot"
                  style={
                    playupMode
                      ? { background: '#22c55e' }
                      : { background: '#22d3a0', boxShadow: 'none' }
                  }
                />
              )}
              {m.isLive ? 'Streaming Now' : 'Stream Available'}
            </span>
            <span className="willow-card-play-tag">
              <PlayIcon /> Watch
            </span>
          </>
        ) : (
          <span className="willow-card-servers-count">
            {m.isEnded ? 'Match Ended' : 'Starts at scheduled time'}
          </span>
        )}
      </div>
    </GlassCard>
  );
});

function MatchCarouselSection({
  config,
  data,
  loading,
  error,
  selectedMatchKey,
  onPlayMatch,
  variant = 'home', // 'home' or 'playup'
}) {
  const gridRef = useRef(null);

  const sortedMatches = useMemo(() => {
    const items = extractRawMatchArray(data);
    const parsed = items
      .map((m, idx) =>
        parseCarouselMatch(
          m,
          {
            category: config.category,
            streamPrefix: config.streamPrefix,
            idPrefix: config.idPrefix,
            playupMode: variant === 'playup',
            fallbackLogo: '/public/favicon.png',
          },
          idx,
          variant === 'playup'
        )
      )
      .filter(Boolean);
    return sortNormalizedMatches(parsed);
  }, [data, config, variant]);

  const hasLiveMatches = useMemo(() => sortedMatches.some((m) => m.isLive), [sortedMatches]);

  const scrollGrid = (direction) => {
    const grid = gridRef.current;
    if (!grid) return;
    const step = grid.firstElementChild ? grid.firstElementChild.offsetWidth + 16 : 320;
    grid.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (loading || error || !hasLiveMatches) {
    return null;
  }

  if (variant === 'playup') {
    return (
      <>
        <div className="divider" id={config.dividerId}>
          {config.dividerLabel}
        </div>
        <div className="sports-section" id={config.sectionId}>
          <div className="section-header">
            <div>
              <div className="s-label">{config.label}</div>
              <div className="s-title">{config.title}</div>
              <div className="s-desc">{config.desc}</div>
            </div>
            <div className="scroll-arrows">
              <button
                type="button"
                className="btn-scroll-arrow"
                id={config.scrollLeftId}
                aria-label={`Scroll ${config.category} left`}
                onClick={() => scrollGrid(-1)}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className="btn-scroll-arrow"
                id={config.scrollRightId}
                aria-label={`Scroll ${config.category} right`}
                onClick={() => scrollGrid(1)}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>

          <div id={config.gridId} className="willow-matches-grid" ref={gridRef}>
            {loading ? (
              <div className="loading-matches">{config.loadingText}</div>
            ) : error || sortedMatches.length === 0 ? (
              <div className="loading-matches">{config.emptyText}</div>
            ) : (
              sortedMatches.map((m, idx) => {
                const matchKey = `${config.key}_${m.id}_${idx}`;
                return (
                  <CompactMatchCard
                    key={matchKey}
                    m={m}
                    category={config.category}
                    matchKey={matchKey}
                    isSelected={selectedMatchKey === matchKey}
                    playupMode
                    onPlayMatch={onPlayMatch}
                  />
                );
              })
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="divider" id={config.dividerId} style={error ? { display: 'none' } : undefined} />
      <div className="section" id={config.sectionId} style={error ? { display: 'none' } : undefined}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="s-label">
              {config.label}
            </div>
            <div className="s-title">{config.title}</div>
            <div className="s-desc">{config.desc}</div>
          </div>
          <div className="scroll-arrows" style={{ display: 'flex', gap: 8, flexShrink: 0, marginBottom: 4 }}>
            <GlassButton
              size="sm"
              surface="liquid"
              tint={0}
              className="btn-scroll-arrow"
              id={config.scrollLeftId}
              aria-label={`Scroll ${config.category} matches left`}
              onClick={() => scrollGrid(-1)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </GlassButton>
            <GlassButton
              size="sm"
              surface="liquid"
              tint={0}
              className="btn-scroll-arrow"
              id={config.scrollRightId}
              aria-label={`Scroll ${config.category} matches right`}
              onClick={() => scrollGrid(1)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </GlassButton>
          </div>
        </div>

        <div id={config.gridId} className="willow-matches-grid" style={{ marginTop: 14 }} ref={gridRef}>
          {loading ? (
            <div
              style={{
                padding: 24,
                color: 'var(--text-3)',
                fontSize: 14,
                width: '100%',
                flex: '1 0 100%',
                textAlign: 'center',
              }}
            >
              {config.loadingText}
            </div>
          ) : sortedMatches.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                color: 'var(--text-3)',
                fontSize: 13,
                width: '100%',
                flex: '1 0 100%',
                textAlign: 'center',
                background: 'rgba(255,255,255,0.02)',
                border: '1px dashed rgba(255,255,255,0.08)',
                borderRadius: 12,
              }}
            >
              {config.emptyText}
            </div>
          ) : (
            sortedMatches.map((m, idx) => {
              const matchKey = `${config.key}_${m.id}_${idx}`;
              return (
                <CompactMatchCard
                  key={matchKey}
                  m={m}
                  category={config.category}
                  matchKey={matchKey}
                  isSelected={selectedMatchKey === matchKey}
                  playupMode={false}
                  onPlayMatch={onPlayMatch}
                />
              );
            })
          )}
        </div>
      </div>
    </>
  );
}

export default memo(MatchCarouselSection);
