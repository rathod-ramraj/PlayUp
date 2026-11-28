import { useMemo, useRef } from 'react';
import {
  extractRawMatchArray,
  parseCarouselMatch,
  sortNormalizedMatches,
} from '../../services/sportsApi';

export default function MatchCarouselSection({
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
            fallbackLogo: variant === 'playup' ? '../public/favicon.png' : '/public/favicon.png',
          },
          idx,
          variant === 'playup'
        )
      )
      .filter(Boolean);
    return sortNormalizedMatches(parsed);
  }, [data, config, variant]);

  const scrollGrid = (direction) => {
    const grid = gridRef.current;
    if (!grid) return;
    const step = grid.firstElementChild ? grid.firstElementChild.offsetWidth + 20 : 340;
    grid.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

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
                const isSelected = selectedMatchKey === matchKey;
                const cardLogo = m.tournamentLogo || m.flagA;
                return (
                  <div
                    key={matchKey}
                    className={`willow-card${m.isLive ? ' is-live' : m.isEnded ? ' is-ended' : ' is-upcoming'}${
                      isSelected ? ' is-selected' : ''
                    }`}
                    onClick={() => {
                      if (m.servers.length > 0) onPlayMatch(m, matchKey);
                    }}
                  >
                    <div className="willow-card-thumb-wrap">
                      {m.posterUrl ? (
                        <img
                          className="willow-card-thumb"
                          src={m.posterUrl}
                          alt={m.matchTitle}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            gap: 16,
                            background: '#000',
                            padding: 16,
                            position: 'relative',
                          }}
                        >
                          {m.tournamentLogo && (
                            <div
                              style={{
                                position: 'absolute',
                                top: 10,
                                left: 10,
                                zIndex: 2,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                background: 'rgba(0,0,0,0.8)',
                                padding: '3px 9px 3px 6px',
                                borderRadius: 999,
                                border: '1px solid rgba(255,255,255,0.14)',
                                backdropFilter: 'blur(10px)',
                                WebkitBackdropFilter: 'blur(10px)',
                              }}
                            >
                              <img
                                src={m.tournamentLogo}
                                alt=""
                                style={{ width: 16, height: 16, objectFit: 'contain', borderRadius: '50%' }}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  if (e.currentTarget.parentElement) {
                                    e.currentTarget.parentElement.style.display = 'none';
                                  }
                                }}
                              />
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: 'var(--text)',
                                  maxWidth: 110,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {m.tournamentName || config.category}
                              </span>
                            </div>
                          )}
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 6,
                              minWidth: 64,
                              textAlign: 'center',
                            }}
                          >
                            <img
                              src={m.flagA}
                              alt=""
                              style={{
                                width: 46,
                                height: 46,
                                objectFit: 'contain',
                                borderRadius: '50%',
                                background: 'rgba(255,255,255,0.06)',
                                padding: 3,
                                border: '1px solid rgba(255,255,255,0.15)',
                                boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
                              }}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/public/favicon.png';
                              }}
                            />
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: 'var(--text)',
                                maxWidth: 85,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {m.teamA || 'Team 1'}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 800,
                              color: '#60a5fa',
                              letterSpacing: 1,
                              background: 'rgba(59,130,246,0.12)',
                              padding: '4px 8px',
                              borderRadius: 6,
                              border: '1px solid rgba(59,130,246,0.25)',
                            }}
                          >
                            VS
                          </span>
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 6,
                              minWidth: 64,
                              textAlign: 'center',
                            }}
                          >
                            <img
                              src={m.flagB}
                              alt=""
                              style={{
                                width: 46,
                                height: 46,
                                objectFit: 'contain',
                                borderRadius: '50%',
                                background: 'rgba(255,255,255,0.06)',
                                padding: 3,
                                border: '1px solid rgba(255,255,255,0.15)',
                                boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
                              }}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/public/favicon.png';
                              }}
                            />
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: 'var(--text)',
                                maxWidth: 85,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {m.teamB || 'Team 2'}
                            </span>
                          </div>
                        </div>
                      )}

                      <div
                        className={`willow-card-badge ${
                          m.isLive ? 'is-live' : m.isEnded ? 'is-ended' : 'is-upcoming'
                        }`}
                      >
                        {m.isLive ? (
                          <>
                            <span className="live-dot" /> LIVE
                          </>
                        ) : m.isEnded ? (
                          'ENDED'
                        ) : (
                          'UPCOMING'
                        )}
                      </div>

                      {m.timeStr && <div className="willow-card-time">{m.timeStr}</div>}
                    </div>

                    <div className="willow-card-body">
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        {cardLogo && !cardLogo.includes('favicon.png') && (
                          <img
                            src={cardLogo}
                            alt=""
                            style={{
                              width: 24,
                              height: 24,
                              objectFit: 'contain',
                              borderRadius: 6,
                              background: 'rgba(255,255,255,0.06)',
                              padding: 2,
                              border: '1px solid rgba(255,255,255,0.12)',
                              flexShrink: 0,
                              marginTop: 1,
                            }}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <div className="willow-card-title">{m.matchTitle}</div>
                      </div>

                      <div className="willow-card-footer">
                        {m.isLive && m.servers.length > 0 ? (
                          <>
                            <span className="willow-card-servers-count">
                              <span className="live-dot" style={{ background: '#22c55e' }} /> {m.servers.length} Live
                              Server{m.servers.length > 1 ? 's' : ''}
                            </span>
                            <span className="willow-card-play-tag">
                              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                                <polygon points="5 3 19 12 5 21 5 3" />
                              </svg>{' '}
                              Watch
                            </span>
                          </>
                        ) : m.servers.length > 0 ? (
                          <>
                            <span className="willow-card-servers-count">
                              {m.servers.length} Server{m.servers.length > 1 ? 's' : ''}
                            </span>
                            <span className="willow-card-play-tag">
                              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                                <polygon points="5 3 19 12 5 21 5 3" />
                              </svg>{' '}
                              Watch
                            </span>
                          </>
                        ) : (
                          <span className="willow-card-servers-count">
                            {m.isEnded ? 'Match Ended' : 'Starts at scheduled time'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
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
            <div className="s-label" style={{ color: '#3b82f6' }}>
              {config.label}
            </div>
            <div className="s-title">{config.title}</div>
            <div className="s-desc">{config.desc}</div>
          </div>
          <div className="scroll-arrows" style={{ display: 'flex', gap: 8, flexShrink: 0, marginBottom: 4 }}>
            <button
              type="button"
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
            </button>
            <button
              type="button"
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
            </button>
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
              const isSelected = selectedMatchKey === matchKey;
              const cardLogo = m.tournamentLogo || m.flagA;
              const showCardLogo =
                cardLogo && cardLogo !== 'favicon.png' && cardLogo !== '/public/favicon.png';

              return (
                <div
                  key={matchKey}
                  className={`willow-card${m.isLive ? ' is-live' : m.isEnded ? ' is-ended' : ' is-upcoming'}${
                    isSelected ? ' is-selected' : ''
                  }`}
                  onClick={() => {
                    if (m.isLive && m.servers.length > 0) {
                      onPlayMatch(m, matchKey);
                    }
                  }}
                >
                  <div className="willow-card-thumb-wrap">
                    {m.posterUrl ? (
                      <img
                        className="willow-card-thumb"
                        src={m.posterUrl}
                        alt={m.matchTitle}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: '100%',
                          gap: 16,
                          background: '#000000',
                          padding: 16,
                          position: 'relative',
                        }}
                      >
                        {m.tournamentLogo && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 10,
                              left: 10,
                              zIndex: 2,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              background: 'rgba(0,0,0,0.8)',
                              padding: '3px 9px 3px 6px',
                              borderRadius: 999,
                              border: '1px solid rgba(255,255,255,0.14)',
                              backdropFilter: 'blur(10px)',
                              WebkitBackdropFilter: 'blur(10px)',
                            }}
                          >
                            <img
                              src={m.tournamentLogo}
                              alt=""
                              style={{ width: 16, height: 16, objectFit: 'contain', borderRadius: '50%' }}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                if (e.currentTarget.parentElement) {
                                  e.currentTarget.parentElement.style.display = 'none';
                                }
                              }}
                            />
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: 'var(--text-1)',
                                maxWidth: 110,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {m.tournamentName || config.category}
                            </span>
                          </div>
                        )}
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 6,
                            minWidth: 64,
                            textAlign: 'center',
                          }}
                        >
                          <img
                            src={m.flagA}
                            alt=""
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: 'contain',
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.06)',
                              padding: 3,
                              border: '1px solid rgba(255,255,255,0.15)',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
                            }}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/public/favicon.png';
                            }}
                          />
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: 'var(--text-1)',
                              maxWidth: 85,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {m.teamA || 'Team 1'}
                          </span>
                        </div>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#60a5fa',
                            letterSpacing: 1,
                            background: 'rgba(59,130,246,0.12)',
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: '1px solid rgba(59,130,246,0.25)',
                          }}
                        >
                          VS
                        </span>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 6,
                            minWidth: 64,
                            textAlign: 'center',
                          }}
                        >
                          <img
                            src={m.flagB}
                            alt=""
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: 'contain',
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.06)',
                              padding: 3,
                              border: '1px solid rgba(255,255,255,0.15)',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
                            }}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/public/favicon.png';
                            }}
                          />
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: 'var(--text-1)',
                              maxWidth: 85,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {m.teamB || 'Team 2'}
                          </span>
                        </div>
                      </div>
                    )}

                    <div
                      className={`willow-card-badge ${
                        m.isLive ? 'is-live' : m.isEnded ? 'is-ended' : 'is-upcoming'
                      }`}
                    >
                      {m.isLive ? (
                        <>
                          <span className="live-dot" style={{ background: '#fff', boxShadow: 'none' }} /> LIVE
                        </>
                      ) : m.isEnded ? (
                        'ENDED'
                      ) : (
                        'UPCOMING'
                      )}
                    </div>

                    {m.timeStr && <div className="willow-card-time">{m.timeStr}</div>}
                  </div>

                  <div className="willow-card-body">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      {showCardLogo && (
                        <img
                          src={cardLogo}
                          alt=""
                          style={{
                            width: 24,
                            height: 24,
                            objectFit: 'contain',
                            borderRadius: 6,
                            background: 'rgba(255,255,255,0.06)',
                            padding: 2,
                            border: '1px solid rgba(255,255,255,0.12)',
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                      <div className="willow-card-title">{m.matchTitle}</div>
                    </div>

                    <div className="willow-card-footer">
                      {m.isLive && m.servers.length > 0 ? (
                        <>
                          <span className="willow-card-servers-count">
                            <span className="live-dot" style={{ background: '#22d3a0', boxShadow: 'none' }} />{' '}
                            {m.servers.length} Live Server{m.servers.length > 1 ? 's' : ''}
                          </span>
                          <span className="willow-card-play-tag">
                            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>{' '}
                            Watch
                          </span>
                        </>
                      ) : (
                        <span className="willow-card-servers-count">
                          {m.isEnded ? 'Match Ended' : 'Starts at scheduled time'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
