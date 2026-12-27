import { memo, useCallback, useEffect, useRef, useState } from 'react';
import BgGrid from '../components/common/BgGrid';
import DevtoolsBlockOverlay from '../components/common/DevtoolsBlockOverlay';
import Navbar from '../components/common/Navbar';
import OneFlixBadge from '../components/common/OneFlixBadge';
import PlayerLiveBadge from '../components/common/PlayerLiveBadge';
import ShareSiteWidget from '../components/common/ShareSiteWidget';
import { ResponsiveGlassCard as GlassCard } from '../components/common/ResponsiveGlass';
import { useDevtoolsGuard } from '../hooks/useDevtoolsGuard';
import { useLiveUsers } from '../hooks/useLiveUsers';
import { usePageScope } from '../hooks/usePageScope';
import { useSeo } from '../hooks/useSeo';
import { PerfController } from '../services/playerCore';
import { injectFitButton, loadShaka } from '../services/shakaLoader';
import { fetchHubMatches } from '../services/sportsApi';

const MatchesLiveBadge = memo(function MatchesLiveBadge() {
  const liveCountText = useLiveUsers();
  return (
    <div className="live-badge player-live-badge" title="Live Views">
      <svg
        className="view-eye-icon"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <span id="playerLiveUsersCount">{liveCountText}</span>
    </div>
  );
});

const MatchGridCard = memo(function MatchGridCard({ match, isSelected, onSelectMatch }) {
  const ev = match.event || {};
  const teamA = ev.teamA || 'TBA';
  const teamB = ev.teamB || 'TBA';
  const flagA = ev.teamAFlag || '/public/favicon.png';
  const flagB = ev.teamBFlag || '/public/favicon.png';
  const eventLogo = ev.logo && !String(ev.logo).includes('favicon.png') ? ev.logo : '';
  const time = ev.startTimeIST ? ev.startTimeIST.replace(/:\d{2}\s/, ' ') : 'Live Now';

  return (
    <GlassCard
      className={`match-card match-glass-card${isSelected ? ' is-selected' : ''}`}
      onClick={() => onSelectMatch(match, 0, true)}
    >
      <div className="match-card-header">
        <span className="match-card-title">
          {eventLogo && (
            <img
              className="willow-card-league-logo"
              src={eventLogo}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <span>{match.title || ev.name || 'Cricket Match'}</span>
        </span>
        <span className="match-card-badge">{match.status === 'live' ? 'LIVE' : 'UPCOMING'}</span>
      </div>
      <div className="match-teams-row">
        <div className="match-team">
          <img
            className="match-team-flag"
            src={flagA}
            alt={teamA}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/public/favicon.png';
            }}
          />
          <span className="match-team-name">{teamA}</span>
        </div>
        <span className="match-vs-divider">VS</span>
        <div className="match-team right">
          <span className="match-team-name">{teamB}</span>
          <img
            className="match-team-flag"
            src={flagB}
            alt={teamB}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/public/favicon.png';
            }}
          />
        </div>
      </div>
      <div className="match-card-footer">
        <span className="match-card-event-meta">{ev.name || 'Cricket Event'}</span>
        <span className="match-card-time-pill">{time}</span>
      </div>
    </GlassCard>
  );
});

export default function MatchesPage() {
  usePageScope('page-matches-body', 'Live Cricket Matches Today — Watch HD Cricket Streams | PlayUp');
  useSeo({
    title: 'Live Cricket Matches Today — Watch HD Cricket Streams | PlayUp',
    description:
      'Watch today live cricket matches, Willow cricket, and upcoming tournament schedules in HD with multi-server streams on PlayUp.',
    canonicalPath: '/matches',
  });
  const dtOpen = useDevtoolsGuard(true);

  const playerWrapRef = useRef(null);
  const playerRatioRef = useRef(null);
  const shakaContainerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const uiRef = useRef(null);
  const currentMatchRef = useRef(null);
  const currentStreamIdxRef = useRef(0);

  const [matches, setMatches] = useState(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [currentStreamIndex, setCurrentStreamIndex] = useState(0);
  const [phVisible, setPhVisible] = useState(true);
  const [isMobileFs, setIsMobileFs] = useState(false);
  const [fsExitVisible, setFsExitVisible] = useState(false);
  const mobileFsRef = useRef(false);
  const fsSyncingRef = useRef(false);
  const [playerTitle, setPlayerTitle] = useState('Select a match below');
  const [playerSub, setPlayerSub] = useState('Pick a live match below to start watching');
  const [playerLogo, setPlayerLogo] = useState('/public/favicon.png');
  const [embedUrl, setEmbedUrl] = useState('');
  const [overlay, setOverlay] = useState({
    show: false,
    title: 'Playback Error',
    desc: 'The stream could not be loaded. Please try an alternate server.',
    icon: '⚠️',
    showNext: true,
  });

  currentMatchRef.current = currentMatch;
  currentStreamIdxRef.current = currentStreamIndex;

  const showOverlay = useCallback((title, desc, icon = '⚠️', showNext = true) => {
    setOverlay({ show: true, title, desc, icon, showNext });
  }, []);

  const hideOverlay = useCallback(() => {
    setOverlay((prev) => ({ ...prev, show: false }));
  }, []);

  const handleShakaError = useCallback(
    (err) => {
      console.error('Shaka Player Error:', err);
      const match = currentMatchRef.current;
      const streams = match && match.dashStreams ? match.dashStreams : [];
      const hasNext = streams.length > 1;

      let title = 'Playback Failed';
      let desc = 'Unable to play this stream. Please switch to another server.';

      if (err && err.code === 1001) {
        const status = err.data && err.data[1] ? err.data[1] : 403;
        title = `Server HTTP ${status}`;
        desc = `The stream provider returned HTTP ${status}. Try switching to another server.`;
      } else if (err && err.code === 4032) {
        title = 'Unsupported Stream Format';
        desc = 'This codec or stream format is not natively supported by your browser.';
      }

      showOverlay(title, desc, '⚠️', hasNext);
    },
    [showOverlay]
  );

  const loadStream = useCallback(
    async (match, index) => {
      if (!match || !match.dashStreams || !match.dashStreams[index]) return;
      setCurrentStreamIndex(index);
      currentStreamIdxRef.current = index;
      hideOverlay();

      const stream = match.dashStreams[index];
      const url = stream.url;
      const isEmbed =
        stream.type === 'embed' ||
        (!url.includes('.mpd') &&
          !url.includes('.m3u8') &&
          (url.includes('player.php') || url.includes('/watch/') || url.includes('embed') || url.includes('trend48')));

      const player = playerRef.current;
      const video = videoRef.current;

      if (isEmbed) {
        try {
          if (player) await player.unload();
        } catch (_) {}
        if (video) video.style.display = 'none';
        setEmbedUrl(url);
        PerfController.setStreaming(true);
        return;
      }

      setEmbedUrl('');
      if (video) video.style.display = 'block';
      if (!player) return;

      player.configure({
        drm: { clearKeys: {} },
        manifest: { defaultPresentationDelay: 4 },
        streaming: {
          bufferingGoal: 15,
          rebufferingGoal: 2,
          bufferBehind: 30,
          jumpLargeGaps: true,
        },
      });

      if (stream.key && typeof stream.key === 'string' && stream.key.includes(':')) {
        const parts = stream.key.split(':');
        const keyId = parts[0].trim().toLowerCase();
        const keyValue = parts[1].trim().toLowerCase();
        player.configure({
          drm: {
            clearKeys: { [keyId]: keyValue },
          },
        });
      }

      try {
        await player.load(url);
        if (video) {
          video.play().catch(() => {
            video.muted = true;
            video.play().catch(() => {});
          });
        }
      } catch (err) {
        handleShakaError(err);
      }
    },
    [handleShakaError, hideOverlay]
  );

  const selectMatch = useCallback(
    (match, streamIdx = 0, scrollToPlayer = true) => {
      setCurrentMatch(match);
      currentMatchRef.current = match;
      setCurrentStreamIndex(streamIdx);
      currentStreamIdxRef.current = streamIdx;
      setPhVisible(false);

      const ev = match.event || {};
      const title = match.title || (ev.teamA && ev.teamB ? `${ev.teamA} vs ${ev.teamB}` : 'Live Cricket Match');
      setPlayerTitle(title);
      setPlayerSub(`${ev.name || match.cat || 'Live Cricket'} • ${ev.startTimeIST || 'Live Now'}`);
      document.title = `${title} - Live Cricket | PlayUp`;

      if (ev.teamAFlag) setPlayerLogo(ev.teamAFlag);
      else if (ev.logo) setPlayerLogo(ev.logo.replace(/^http:\/\//i, 'https://'));
      else setPlayerLogo('/public/favicon.png');

      if (match.dashStreams && match.dashStreams.length > 0) {
        loadStream(match, streamIdx);
      } else {
        showOverlay('No Streams Available', 'There are no live streams available for this match yet.', '⏳', false);
      }

      if (scrollToPlayer) {
        playerWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [loadStream, showOverlay]
  );

  const reloadMatchesList = useCallback(async () => {
    const list = await fetchHubMatches();
    if (list && list.length > 0) {
      setMatches(list);
      setFetchFailed(false);
      if (currentMatchRef.current) {
        const updated = list.find((m) => String(m.id) === String(currentMatchRef.current.id));
        if (updated) {
          setCurrentMatch(updated);
          currentMatchRef.current = updated;
        }
      }
    } else if (!matches || matches.length === 0) {
      setMatches([]);
      setFetchFailed(true);
    }
  }, [matches]);

  const reloadCurrentMatch = useCallback(() => {
    const m = currentMatchRef.current;
    if (m && m.dashStreams && m.dashStreams[currentStreamIdxRef.current]) {
      loadStream(m, currentStreamIdxRef.current);
    } else {
      reloadMatchesList();
    }
  }, [loadStream, reloadMatchesList]);

  const playNextStream = useCallback(() => {
    const m = currentMatchRef.current;
    if (!m || !m.dashStreams || !m.dashStreams.length) return;
    const next = (currentStreamIdxRef.current + 1) % m.dashStreams.length;
    loadStream(m, next);
  }, [loadStream]);

  const getFullscreenElement = () =>
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null;

  const exitPlayerFullscreen = useCallback((e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const rootEl = document.documentElement;
    const fsEl = getFullscreenElement();
    if (
      !mobileFsRef.current &&
      !fsEl &&
      !rootEl.classList.contains('is-fullscreen') &&
      !rootEl.classList.contains('player-mobile-fs')
    ) {
      return;
    }
    fsSyncingRef.current = true;
    mobileFsRef.current = false;
    rootEl.classList.remove('player-mobile-fs', 'is-fullscreen');
    document.body.style.overflow = '';
    setIsMobileFs(false);
    setFsExitVisible(false);
    try {
      if (window.screen && window.screen.orientation && window.screen.orientation.unlock) {
        window.screen.orientation.unlock();
      }
    } catch (_) {}
    const exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (fsEl && exit) {
      Promise.resolve(exit.call(document))
        .catch(() => {})
        .finally(() => {
          fsSyncingRef.current = false;
        });
    } else {
      fsSyncingRef.current = false;
    }
  }, []);

  const togglePlayerFullscreen = useCallback(
    (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (mobileFsRef.current || getFullscreenElement()) {
        exitPlayerFullscreen();
        return;
      }
      const elRatio = playerRatioRef.current;
      if (!elRatio) return;
      const isMobile = window.matchMedia('(max-width: 768px)').matches;
      const req =
        elRatio.requestFullscreen ||
        elRatio.webkitRequestFullscreen ||
        elRatio.mozRequestFullScreen ||
        elRatio.msRequestFullscreen;

      if (req) {
        Promise.resolve(req.call(elRatio)).catch(() => {
          if (isMobile) {
            mobileFsRef.current = true;
            document.documentElement.classList.add('player-mobile-fs');
            document.body.style.overflow = 'hidden';
            setIsMobileFs(true);
            setFsExitVisible(true);
            PerfController.setStreaming(true);
          } else {
            document.documentElement.classList.remove('is-fullscreen');
          }
        });
      } else if (isMobile) {
        mobileFsRef.current = true;
        document.documentElement.classList.add('player-mobile-fs');
        document.body.style.overflow = 'hidden';
        setIsMobileFs(true);
        setFsExitVisible(true);
        PerfController.setStreaming(true);
      }
    },
    [exitPlayerFullscreen]
  );

  useEffect(() => {
    let cancelled = false;
    const video = videoRef.current;
    const container = shakaContainerRef.current;
    if (!video || !container) return undefined;

    PerfController.init({ playerEl: playerWrapRef.current });

    const unmuteOnce = () => {
      if (video.muted) {
        video.muted = false;
        video.volume = 1;
      }
    };

    const onPlaying = () => PerfController.setStreaming(true);
    const onPause = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        PerfController.setStreaming(false);
      }
    };
    const onEnded = () => PerfController.setStreaming(false);

    const updateFsExitBtn = () => {
      if (fsSyncingRef.current) return;
      const isFs = Boolean(getFullscreenElement());
      document.documentElement.classList.toggle('is-fullscreen', isFs);
      setFsExitVisible(isFs || mobileFsRef.current);
      if (!isFs && mobileFsRef.current) {
        mobileFsRef.current = false;
        document.documentElement.classList.remove('player-mobile-fs');
        document.body.style.overflow = '';
        setIsMobileFs(false);
      }
      if (isFs) PerfController.setStreaming(true);
      else if (video && !video.paused) PerfController.setStreaming(true);
      else PerfController.setStreaming(false);
    };

    container.addEventListener('pointerdown', unmuteOnce, { capture: true, once: true });
    container.addEventListener('click', unmuteOnce, { capture: true, once: true });
    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    document.addEventListener('fullscreenchange', updateFsExitBtn);
    document.addEventListener('webkitfullscreenchange', updateFsExitBtn);
    document.addEventListener('mozfullscreenchange', updateFsExitBtn);

    loadShaka({ version: '4.16.2', withMux: true })
      .then((shaka) => {
        if (cancelled || !shaka) return;
        shaka.polyfill.installAll();

        const p = new shaka.Player();
        p.attach(video);
        const ui = new shaka.ui.Overlay(p, container, video);

        ui.configure({
          controlPanelElements: [
            'play_pause',
            'mute',
            'volume',
            'spacer',
            'time_and_duration',
            'quality',
            'fullscreen',
          ],
          addBigPlayButton: false,
          doubleClickForFullscreen: true,
        });

        setTimeout(() => {
          if (!cancelled) injectFitButton(container, video, false);
        }, 120);

        p.addEventListener('error', (event) => {
          handleShakaError(event.detail);
        });

        playerRef.current = p;
        uiRef.current = ui;

        return fetchHubMatches().then((list) => {
          if (cancelled) return;
          if (list && list.length > 0) {
            setMatches(list);
            setFetchFailed(false);
          } else {
            setMatches([]);
            setFetchFailed(true);
          }
        });
      })
      .catch(() => {
        if (!cancelled) {
          setMatches([]);
          setFetchFailed(true);
        }
      });

    const pollId = setInterval(() => {
      fetchHubMatches().then((list) => {
        if (cancelled || !list || !list.length) return;
        setMatches(list);
        setFetchFailed(false);
        if (currentMatchRef.current) {
          const updated = list.find((m) => String(m.id) === String(currentMatchRef.current.id));
          if (updated) {
            setCurrentMatch(updated);
            currentMatchRef.current = updated;
          }
        }
      });
    }, 60000);

    return () => {
      cancelled = true;
      clearInterval(pollId);
      container.removeEventListener('pointerdown', unmuteOnce, { capture: true });
      container.removeEventListener('click', unmuteOnce, { capture: true });
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      document.removeEventListener('fullscreenchange', updateFsExitBtn);
      document.removeEventListener('webkitfullscreenchange', updateFsExitBtn);
      document.removeEventListener('mozfullscreenchange', updateFsExitBtn);
      document.documentElement.classList.remove('is-fullscreen', 'player-mobile-fs', 'perf-streaming', 'perf-iframe-active');
      document.body.style.overflow = '';
      PerfController.setStreaming(false);
      try {
        uiRef.current?.destroy();
      } catch (_) {}
      try {
        playerRef.current?.destroy();
      } catch (_) {}
    };
  }, [handleShakaError]);

  const streams = currentMatch && currentMatch.dashStreams ? currentMatch.dashStreams : [];

  return (
    <div className="page-matches">
      <BgGrid />
      <DevtoolsBlockOverlay open={dtOpen} />
      <Navbar variant="matches" />

      <main>
        <div className={`player-wrap${isMobileFs ? ' is-mobile-fs' : ''}`} id="player" ref={playerWrapRef}>
          <div className="player-card">
            <div className="player-bar">
              <div className="player-info">
                <div className="ch-icon">
                  <img
                    id="playerLogo"
                    src={playerLogo}
                    alt="PlayUp Free Live Cricket Logo"
                    referrerPolicy="no-referrer"
                    onError={() => setPlayerLogo('/public/favicon.png')}
                  />
                </div>
                <div className="player-info-text">
                  <div className="ch-name-row">
                    <span className="ch-live-dot" aria-hidden="true" />
                    <div className="ch-name" id="playerTitle">
                      {playerTitle}
                    </div>
                  </div>
                  <div className="ch-meta" id="playerSub">
                    {playerSub}
                  </div>
                </div>
              </div>
              <div className="player-actions">
                <MatchesLiveBadge />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm player-fs-btn"
                  id="playerFsBtn"
                  aria-label="Toggle full screen"
                  title="Full Screen"
                  onClick={togglePlayerFullscreen}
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
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm player-reload-btn"
                  id="playerReloadBtn"
                  onClick={reloadCurrentMatch}
                  aria-label="Reload stream"
                  title="Reload Stream"
                >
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
                  <span className="reload-label">Reload</span>
                </button>
              </div>
            </div>

            <div className="player-ratio" id="playerRatio" ref={playerRatioRef}>
              <OneFlixBadge />
              <PlayerLiveBadge />
              <div id="shaka-container" ref={shakaContainerRef}>
                <video id="video" ref={videoRef} playsInline preload="metadata" />
                {embedUrl && (
                  <iframe
                    className="player-embed"
                    src={embedUrl}
                    width="600"
                    height="400"
                    title="Iframe Example"
                    allowFullScreen
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    frameBorder="0"
                    referrerPolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
                    style={{ display: 'block' }}
                  />
                )}
              </div>

              {phVisible && (
                <div className="player-ph" id="playerPh">
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="rgba(255,255,255,.15)" aria-hidden="true">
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
                    Select a match below to start watching
                  </span>
                </div>
              )}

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
                onClick={exitPlayerFullscreen}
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

              <div className={`player-msg-overlay${overlay.show ? ' show' : ''}`} id="playerMsgOverlay">
                <div className="msg-icon" id="msgIcon">
                  {overlay.icon}
                </div>
                <div className="msg-title" id="msgTitle">
                  {overlay.title}
                </div>
                <div className="msg-desc" id="msgDesc">
                  {overlay.desc}
                </div>
                <button
                  type="button"
                  className="ch-btn active"
                  id="nextStreamBtn"
                  onClick={playNextStream}
                  style={{ display: overlay.showNext ? 'inline-flex' : 'none' }}
                >
                  <span>Try Next Server</span>
                </button>
              </div>
            </div>

            <div className="server-strip" id="serverStrip" style={{ display: streams.length > 0 ? 'flex' : 'none' }}>
              <span className="server-strip-label">Servers:</span>
              <div className="server-pills" id="serverPills">
                {streams.map((s, idx) => {
                  const typeTag = (s.type || (s.url && s.url.includes('.mpd') ? 'DASH' : 'HLS')).toUpperCase();
                  const hasKey = Boolean(s.key);
                  const isActive = idx === currentStreamIndex;
                  return (
                    <button
                      key={`${s.url}-${idx}`}
                      type="button"
                      className={`ch-btn${isActive ? ' active' : ''}`}
                      onClick={() => loadStream(currentMatch, idx)}
                    >
                      <span>{s.title || `Server ${idx + 1}`}</span>
                      <span className="tag-badge">
                        {typeTag}
                        {hasKey ? ' • DRM' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className="player-note-banner"
            style={{
              marginTop: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 16px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--glass-border-2)',
              borderRadius: 'var(--r-md, 12px)',
              fontSize: 13,
              color: 'var(--text-2)',
              textAlign: 'center',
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
            <span>
              <strong>Note:</strong> If the match stream is not playing, switch to another server below or reload the
              player.
            </span>
          </div>
        </div>

        <div className="divider" />

        <div className="section" id="matches">
          <div className="sec-header">
            <div>
              <div className="s-label">Live Schedule</div>
              <h2 className="sec-title">Featured Matches</h2>
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-2)' }} id="matchesCount">
              {matches === null ? 'Loading matches...' : `${matches.length} Matches Scheduled`}
            </span>
          </div>

          <div className="match-grid" id="matchesGrid">
            {matches === null ? (
              <>
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
              </>
            ) : fetchFailed ? (
              <div style={{ gridColumn: '1/-1', padding: 32, textAlign: 'center', color: 'var(--text-2)' }}>
                Failed to load live matches. Please check your network connection.
              </div>
            ) : matches.length === 0 ? (
              <div style={{ gridColumn: '1/-1', padding: 28, textAlign: 'center', color: 'var(--text-2)' }}>
                No live matches scheduled at this moment.
              </div>
            ) : (
              matches.map((m) => (
                <MatchGridCard
                  key={m.id}
                  match={m}
                  isSelected={Boolean(currentMatch && String(currentMatch.id) === String(m.id))}
                  onSelectMatch={selectMatch}
                />
              ))
              )}
          </div>
        </div>
      </main>

      <ShareSiteWidget />
    </div>
  );
}
