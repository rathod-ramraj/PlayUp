import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BgGrid from '../components/common/BgGrid';
import GlassSettingsControl from '../components/common/GlassSettingsControl';
import OneFlixBadge from '../components/common/OneFlixBadge';
import PlayerLiveBadge from '../components/common/PlayerLiveBadge';
import ShareSiteWidget from '../components/common/ShareSiteWidget';
import MatchCarouselSection from '../components/home/MatchCarouselSection';
import { usePageScope } from '../hooks/usePageScope';
import { useSeo } from '../hooks/useSeo';
import { fetchStreamById, loadChannelsDirectory } from '../services/channelsApi';
import { fetchSportsWithFallback, SPORTS_CAROUSEL_APIS } from '../services/sportsApi';

function hasEmbeddedBadge(url) {
  if (!url) return false;
  const u = String(url).toLowerCase();
  return (
    u.includes('/cricket/') ||
    u.includes('playupp.pages.dev') ||
    u.includes('allrounder3-0') ||
    u.includes('allrounder2-0')
  );
}

export default function PlayUpAltPage() {
  usePageScope('page-playup-body', 'PlayUp Live Sports Player — 24/7 Channels & Match Streams');
  useSeo({
    title: 'PlayUp Live Sports Player — 24/7 Channels & Match Streams',
    description:
      'Stream 24/7 live sports TV channels, live cricket, FanCode, Sony LIV, Willow, football, and world sports on PlayUp.',
    canonicalPath: '/cricket/playup',
  });
  const [searchParams] = useSearchParams();

  const [modalState, setModalState] = useState('open'); // 'open' | 'closing' | 'closed'
  const [toastVisible, setToastVisible] = useState(false);

  const [channels, setChannels] = useState(null);
  const [iframeSrc, setIframeSrc] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  const [activeMatch, setActiveMatch] = useState(null); // { matchTitle, servers, key }
  const [currentServerId, setCurrentServerId] = useState(null);

  const [carouselsState, setCarouselsState] = useState(() =>
    SPORTS_CAROUSEL_APIS.reduce((acc, cfg) => {
      acc[cfg.key] = { data: null, loading: true, error: false };
      return acc;
    }, {})
  );

  const loadStaticServer = useCallback((server) => {
    if (!server || !server.iframeSrc) return;
    setActiveMatch(null);
    setErrorVisible(false);
    setIframeSrc(server.iframeSrc);
    setCurrentServerId(server.id);
  }, []);

  const handlePlayCarouselMatch = useCallback((match, matchKey) => {
    if (!match || !Array.isArray(match.servers) || match.servers.length === 0) return;
    const servers = match.servers.map((s) => ({
      id: s.streamId,
      name: s.label,
      iframeSrc: s.playUrl || s.url,
    }));
    setActiveMatch({ matchTitle: match.matchTitle, servers, key: matchKey });
    setErrorVisible(false);
    setIframeSrc(servers[0].iframeSrc);
    setCurrentServerId(servers[0].id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackToChannels = useCallback(() => {
    setActiveMatch(null);
    if (channels && channels.length > 0) {
      const cur = channels.find((c) => c.id === currentServerId) || channels[0];
      loadStaticServer(cur);
    }
  }, [channels, currentServerId, loadStaticServer]);

  const handleCloseModal = useCallback(() => {
    setModalState('closing');
    setTimeout(() => setModalState('closed'), 200);
  }, []);

  const handleJoinTelegram = useCallback(() => {
    window.open('https://t.me/meme_adda_098', '_blank');
    setModalState('closed');
  }, []);

  const handleCopyLink = useCallback(() => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 2500);
      });
    }
  }, []);

  // Load 24/7 channels + optional ?id= query param
  useEffect(() => {
    let cancelled = false;
    const reqId = searchParams.get('id');

    loadChannelsDirectory()
      .then(({ channels: list }) => {
        if (cancelled) return;
        const valid = (list || []).filter((ch) => ch && ch.iframeSrc);
        setChannels(valid);

        if (reqId) {
          const match = valid.find((s) => s.id.toLowerCase() === reqId.toLowerCase());
          if (match) {
            loadStaticServer(match);
          } else {
            fetchStreamById(reqId)
              .then((src) => {
                if (cancelled) return;
                setErrorVisible(false);
                setIframeSrc(src);
                setCurrentServerId(null);
              })
              .catch(() => {
                if (!cancelled) setErrorVisible(true);
              });
          }
        } else if (valid.length > 0) {
          loadStaticServer(valid[0]);
        } else {
          setErrorVisible(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setChannels([]);
        if (reqId) {
          fetchStreamById(reqId)
            .then((src) => {
              if (!cancelled) {
                setErrorVisible(false);
                setIframeSrc(src);
              }
            })
            .catch(() => {
              if (!cancelled) setErrorVisible(true);
            });
        } else {
          setErrorVisible(true);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load all 6 carousels via shared API helpers
  useEffect(() => {
    let cancelled = false;

    SPORTS_CAROUSEL_APIS.forEach((cfg) => {
      fetchSportsWithFallback(cfg.url, cfg.secondaryUrl, 4500)
        .then((data) => {
          if (cancelled) return;
          setCarouselsState((prev) => ({
            ...prev,
            [cfg.key]: { data, loading: false, error: false },
          }));
        })
        .catch(() => {
          if (cancelled) return;
          setCarouselsState((prev) => ({
            ...prev,
            [cfg.key]: { data: null, loading: false, error: true },
          }));
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const displayedServers = activeMatch ? activeMatch.servers : channels || [];

  return (
    <div className="page-playup">
      <BgGrid />
      {modalState !== 'closed' && (
        <div
          className="modal-overlay"
          id="joinModal"
          style={modalState === 'closing' ? { animation: 'fadeOut 0.2s ease forwards' } : undefined}
        >
          <div className="modal">
            <div className="modal-icon">
              <svg viewBox="0 0 24 24">
                <path d="M9.04 15.47l-.4 5.65c.57 0 .82-.25 1.13-.55l2.72-2.6 5.64 4.13c1.03.57 1.76.27 2.04-.95l3.7-17.37c.36-1.65-.6-2.3-1.6-1.92L1.66 9.74c-1.58.61-1.55 1.5-.27 1.9l5.58 1.74L19.46 5.6c.58-.36 1.1-.16.67.2" />
              </svg>
            </div>
            <h2>Join PLAYUP</h2>
            <p>Get live stream links, updates &amp; more — straight to your Telegram.</p>
            <div className="modal-actions">
              <button type="button" className="modal-primary" id="modalJoin" onClick={handleJoinTelegram}>
                Join Telegram Community
              </button>
              <button type="button" className="modal-secondary" id="modalSkip" onClick={handleCloseModal}>
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast${toastVisible ? ' show' : ''}`} id="toast">
        ✓ Link copied to clipboard
      </div>

      <nav className="navbar">
        <div className="logo">PLAYUP</div>
        <div className="playup-alt-nav-right" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <PlayerLiveBadge inNav />
          <GlassSettingsControl />
        </div>
      </nav>

      <div className="container">
        <div className={`player-wrap${hasEmbeddedBadge(iframeSrc) ? ' has-embed-badge' : ''}`}>
          <OneFlixBadge />
          <div id="player-container">
            {iframeSrc && (
              <iframe
                key={iframeSrc}
                src={iframeSrc}
                width="600"
                height="400"
                title="Iframe Example"
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
              />
            )}
          </div>
        </div>

        <div className="error-box" id="errorBox" style={{ display: errorVisible ? 'block' : 'none' }}>
          ⚠ Invalid or unavailable stream ID. Please check the link.
        </div>

        <div className="divider">Servers</div>

        <div className="card">
          <div
            className="card-title"
            id="serverCardHeader"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
          >
            <span
              id="serverCardTitle"
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {activeMatch ? activeMatch.matchTitle : 'Streaming Servers'}
            </span>
            <button
              type="button"
              id="backToChannelsBtn"
              onClick={handleBackToChannels}
              style={{
                display: activeMatch ? 'inline-block' : 'none',
                background: 'none',
                border: 'none',
                color: 'var(--accent2)',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'uppercase',
                letterSpacing: 1,
                whiteSpace: 'nowrap',
                padding: 0,
              }}
            >
              ← 24/7 Channels
            </button>
          </div>
          <div className="server-grid" id="serverGrid">
            {channels === null && !activeMatch ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--muted)', fontSize: 13, padding: '12px 0' }}>
                Loading servers...
              </div>
            ) : displayedServers.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--muted)', fontSize: 13, padding: '12px 0' }}>
                No servers available
              </div>
            ) : (
              displayedServers.map((server) => (
                <button
                  key={server.id}
                  type="button"
                  className={`server-btn${server.id === currentServerId ? ' active' : ''}`}
                  data-server={server.id}
                  onClick={() => {
                    if (activeMatch) {
                      setIframeSrc(server.iframeSrc);
                      setCurrentServerId(server.id);
                    } else {
                      loadStaticServer(server);
                    }
                  }}
                >
                  <span className="server-dot" />
                  <span>{server.name}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {SPORTS_CAROUSEL_APIS.map((cfg) => {
          const st = carouselsState[cfg.key] || { data: null, loading: true, error: false };
          return (
            <MatchCarouselSection
              key={cfg.key}
              config={cfg}
              data={st.data}
              loading={st.loading}
              error={st.error}
              selectedMatchKey={activeMatch?.key || null}
              onPlayMatch={handlePlayCarouselMatch}
              variant="playup"
            />
          );
        })}

        <div className="divider">Community</div>

        <div className="card">
          <div className="card-title">Stay Connected</div>
          <a href="https://t.me/meme_adda_098" className="community-btn" target="_blank" rel="noopener noreferrer">
            <div className="left">
              <div className="icon-wrap">
                <svg viewBox="0 0 24 24">
                  <path d="M9.04 15.47l-.4 5.65c.57 0 .82-.25 1.13-.55l2.72-2.6 5.64 4.13c1.03.57 1.76.27 2.04-.95l3.7-17.37c.36-1.65-.6-2.3-1.6-1.92L1.66 9.74c-1.58.61-1.55 1.5-.27 1.9l5.58 1.74L19.46 5.6c.58-.36 1.1-.16.67.2" />
                </svg>
              </div>
              <div>
                <div className="label">Telegram Channel</div>
                <div className="sublabel">Live updates &amp; new stream links</div>
              </div>
            </div>
            <div className="arrow">
              <svg viewBox="0 0 24 24">
                <path
                  d="M9 18l6-6-6-6"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </div>
          </a>
        </div>

        <div className="divider">Share</div>

        <div className="card">
          <div className="card-title">Share This Stream</div>
          <button type="button" className="share-btn" id="shareBtn" onClick={handleCopyLink}>
            <svg viewBox="0 0 24 24">
              <path
                d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"
                stroke="#fff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            Copy Stream Link
          </button>
          <div className="share-note">
            <svg viewBox="0 0 24 24">
              <path
                d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 8v4M12 16h.01"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            Best viewed in Chrome browser
          </div>
        </div>
      </div>

      <div className="footer">
        Disclaimer: We only link to streams available on the internet. We do not host any content.
      </div>

      <ShareSiteWidget />
    </div>
  );
}
