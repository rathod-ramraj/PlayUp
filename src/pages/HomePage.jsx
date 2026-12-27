import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BgGrid from '../components/common/BgGrid';
import DevtoolsBlockOverlay from '../components/common/DevtoolsBlockOverlay';
import Footer from '../components/common/Footer';
import Navbar from '../components/common/Navbar';
import OneFlixFab from '../components/common/OneFlixFab';
import ShareSiteWidget from '../components/common/ShareSiteWidget';
import ChannelsDirectory from '../components/home/ChannelsDirectory';
import FeaturesSection from '../components/home/FeaturesSection';
import GlassCtaSection from '../components/home/GlassCtaSection';
import Hero from '../components/home/Hero';
import LivePlayer from '../components/home/LivePlayer';
import MatchCarouselSection from '../components/home/MatchCarouselSection';
import StarSportsSection from '../components/home/StarSportsSection';
import { useDevtoolsGuard } from '../hooks/useDevtoolsGuard';
import { usePageScope } from '../hooks/usePageScope';
import { usePlayerKeyboard } from '../hooks/usePlayerKeyboard';
import { useSeo } from '../hooks/useSeo';
import {
  cleanChannelName,
  FALLBACK_CHANNELS,
  fetchStreamById,
  FIRST_CHANNEL,
  getMeta,
  INITIAL_VISIBLE_CHANNELS,
  loadChannelsDirectory,
} from '../services/channelsApi';
import { LivePlayerCore, PerfController } from '../services/playerCore';
import {
  fetchFeaturedCricketMatches,
  fetchSportsChannelsList,
  fetchSportsWithFallback,
  scrollToHomeSection,
  SPORTS_CAROUSEL_APIS,
} from '../services/sportsApi';

const MATCH_PREFIXES = ['willow_m_', 'world_m_', 'football_m_', 'fancode_m_', 'cricket_m_', 'sonyliv_m_'];

function isCarouselStreamId(id) {
  if (!id) return false;
  return MATCH_PREFIXES.some((prefix) => String(id).startsWith(prefix));
}

function buildInitialChannels() {
  return INITIAL_VISIBLE_CHANNELS.map((item) => {
    if (item.id === FIRST_CHANNEL.id) return FIRST_CHANNEL;
    const match = FALLBACK_CHANNELS.find((f) => f.id === item.id);
    return match || { id: item.id, name: item.name, type: 'iframe', iframeSrc: '' };
  });
}

export default function HomePage() {
  usePageScope('page-home-body', 'PlayUp | Live Sports — Watch Free Live Cricket & Football HD');
  useSeo({
    title: 'PlayUp | Live Sports — Watch Free Live Cricket & Football HD',
    description:
      'Watch free live cricket, IPL, T20 World Cup, football, FanCode, Sony LIV, Willow, and Star Sports HD live channels online on PlayUp. Instant backup servers with zero signup.',
    canonicalPath: '/',
  });
  const dtOpen = useDevtoolsGuard(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const playerWrapRef = useRef(null);
  const playerRatioRef = useRef(null);
  const curIdRef = useRef(null);
  const lowLatRef = useRef(true);
  const retryMapRef = useRef({});
  const stallTimerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const mobileFsRef = useRef(false);
  const fsSyncingRef = useRef(false);
  const dynamicChannelsRef = useRef({});
  const channelsRef = useRef([]);
  const metaMapRef = useRef({});

  const [channels, setChannels] = useState(buildInitialChannels);
  const [metaMap, setMetaMap] = useState({});
  const [featuredMatches, setFeaturedMatches] = useState(null);
  const [sportsChannelsData, setSportsChannelsData] = useState(null);
  const [carouselsState, setCarouselsState] = useState(() =>
    SPORTS_CAROUSEL_APIS.reduce((acc, cfg) => {
      acc[cfg.key] = { data: null, loading: true, error: false };
      return acc;
    }, {})
  );

  const [activeChannelId, setActiveChannelId] = useState(null);
  const [selectedMatchKey, setSelectedMatchKey] = useState(null);
  const [serverStripServers, setServerStripServers] = useState([]);
  const [currentTitle, setCurrentTitle] = useState(FIRST_CHANNEL.name);
  const [currentSub, setCurrentSub] = useState(`${FIRST_CHANNEL.subtitle} · HD Live`);
  const [currentLogo, setCurrentLogo] = useState('/public/favicon.png');
  const [phState, setPhState] = useState({
    visible: false,
    message: 'Select a channel below to start watching',
    showSpinner: false,
  });
  const [errorVisible, setErrorVisible] = useState(false);
  const [isMobileFs, setIsMobileFs] = useState(false);
  const [fsExitVisible, setFsExitVisible] = useState(false);
  const [toastState, setToastState] = useState({ visible: false, text: '' });

  channelsRef.current = channels;
  metaMapRef.current = metaMap;

  const showToast = useCallback((msg, ms = 1600) => {
    setToastState({ visible: true, text: msg });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastState((prev) => ({ ...prev, visible: false }));
    }, ms);
  }, []);

  const setHomePageTitle = useCallback(() => {
    document.title = 'PlayUp | Live Sports — Watch Free Live Cricket & Football HD';
  }, []);

  const smoothScrollTo = useCallback(
    (sel) => {
      scrollToHomeSection(sel, navigate);
    },
    [navigate]
  );

  const isMobilePlayer = () => window.matchMedia('(max-width: 768px)').matches;

  const lockPlayerLandscape = () => {
    try {
      const ori = window.screen && window.screen.orientation;
      if (ori && ori.lock) {
        return ori.lock('landscape').catch(() => ori.lock('landscape-primary').catch(() => {}));
      }
    } catch (_) {}
    return Promise.resolve();
  };

  const unlockPlayerLandscape = () => {
    try {
      if (window.screen && window.screen.orientation && window.screen.orientation.unlock) {
        window.screen.orientation.unlock();
      }
    } catch (_) {}
  };

  const getFullscreenElement = () =>
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null;

  const exitNativeFullscreen = () => {
    if (!getFullscreenElement()) return Promise.resolve();
    const exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (!exit) return Promise.resolve();
    try {
      return Promise.resolve(exit.call(document)).catch(() => {});
    } catch (_) {
      return Promise.resolve();
    }
  };

  const requestNativeFullscreen = (el) => {
    if (!el) return Promise.reject(new Error('no target'));
    const req =
      el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (!req) return Promise.reject(new Error('unsupported'));
    try {
      return Promise.resolve(req.call(el));
    } catch (err) {
      return Promise.reject(err);
    }
  };

  const exitMobilePlayerFs = useCallback(() => {
    const rootEl = document.documentElement;
    const hasActiveFs =
      mobileFsRef.current ||
      Boolean(getFullscreenElement()) ||
      rootEl.classList.contains('is-fullscreen') ||
      rootEl.classList.contains('player-mobile-fs');
    if (!hasActiveFs) return;
    fsSyncingRef.current = true;
    mobileFsRef.current = false;
    rootEl.classList.remove('player-mobile-fs', 'is-fullscreen');
    document.body.style.overflow = '';
    setIsMobileFs(false);
    setFsExitVisible(false);
    unlockPlayerLandscape();
    exitNativeFullscreen().finally(() => {
      fsSyncingRef.current = false;
    });
  }, []);

  const enterMobilePlayerFs = useCallback(() => {
    if (mobileFsRef.current) return;
    const elRatio = playerRatioRef.current;
    if (!elRatio) return;
    mobileFsRef.current = true;
    fsSyncingRef.current = true;

    const video = elRatio.querySelector('video');
    if (video && typeof video.webkitEnterFullscreen === 'function') {
      const onEnd = () => {
        video.removeEventListener('webkitendfullscreen', onEnd);
        if (mobileFsRef.current) exitMobilePlayerFs();
      };
      video.addEventListener('webkitendfullscreen', onEnd);
      try {
        video.webkitEnterFullscreen();
        lockPlayerLandscape();
        PerfController.setStreaming(true);
        fsSyncingRef.current = false;
        return;
      } catch (_) {
        video.removeEventListener('webkitendfullscreen', onEnd);
      }
    }

    const canNative = !!(
      elRatio.requestFullscreen ||
      elRatio.webkitRequestFullscreen ||
      elRatio.mozRequestFullScreen ||
      elRatio.msRequestFullscreen
    );
    if (canNative) {
      requestNativeFullscreen(elRatio)
        .then(() => {
          document.documentElement.classList.add('is-fullscreen');
          setFsExitVisible(true);
          lockPlayerLandscape();
          PerfController.setStreaming(true);
          fsSyncingRef.current = false;
        })
        .catch(() => {
          document.documentElement.classList.add('player-mobile-fs');
          document.body.style.overflow = 'hidden';
          setIsMobileFs(true);
          setFsExitVisible(true);
          lockPlayerLandscape();
          PerfController.setStreaming(true);
          fsSyncingRef.current = false;
        });
      return;
    }

    document.documentElement.classList.add('player-mobile-fs');
    document.body.style.overflow = 'hidden';
    setIsMobileFs(true);
    setFsExitVisible(true);
    lockPlayerLandscape();
    PerfController.setStreaming(true);
    fsSyncingRef.current = false;
  }, [exitMobilePlayerFs]);

  const togglePlayerFullscreen = useCallback(
    (evt) => {
      if (evt && evt.preventDefault) evt.preventDefault();
      if (evt && evt.stopPropagation) evt.stopPropagation();
      if (mobileFsRef.current || getFullscreenElement()) {
        exitMobilePlayerFs();
        return;
      }
      if (isMobilePlayer()) {
        enterMobilePlayerFs();
        return;
      }
      const elRatio = playerRatioRef.current;
      if (!elRatio) return;
      requestNativeFullscreen(elRatio).catch(() => {
        document.documentElement.classList.remove('is-fullscreen');
      });
    },
    [enterMobilePlayerFs, exitMobilePlayerFs]
  );

  const showIdlePlayer = useCallback(() => {
    if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    if (playerRatioRef.current) {
      LivePlayerCore.destroy(playerRatioRef.current);
      playerRatioRef.current.classList.remove('is-iframe-active');
    }
    curIdRef.current = null;
    setActiveChannelId(null);
    setPhState({
      visible: true,
      message: 'Select a channel below to start watching',
      showSpinner: false,
    });
    setCurrentTitle('Select a channel');
    setCurrentSub('Pick a live channel below to start watching');
    setHomePageTitle();
  }, [setHomePageTitle]);

  const findChannel = useCallback((id) => {
    if (!id) return null;
    if (dynamicChannelsRef.current[id]) return dynamicChannelsRef.current[id];
    const fromState = channelsRef.current.find((c) => c.id === id);
    if (fromState) return fromState;
    if (FIRST_CHANNEL.id === id) return FIRST_CHANNEL;
    return FALLBACK_CHANNELS.find((c) => c.id === id) || null;
  }, []);

  const switchChannelRef = useRef(null);

  const showStreamFailure = useCallback(() => {
    if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    const elRatio = playerRatioRef.current;
    if (elRatio) {
      LivePlayerCore.destroy(elRatio);
      elRatio.classList.remove('is-iframe-active');
    }

    if (curIdRef.current === 'eng') {
      const count = parseInt(sessionStorage.getItem('eng_auto_reload_count') || '0', 10);
      if (count < 3) {
        sessionStorage.setItem('eng_auto_reload_count', String(count + 1));
        showToast(`Main 1 stream error - auto-reloading player (${count + 1}/3)...`, 3000);
        retryTimerRef.current = setTimeout(() => {
          if (curIdRef.current && switchChannelRef.current) {
            switchChannelRef.current(curIdRef.current);
          }
        }, 3000);
        return;
      }
    }

    setPhState({
      visible: true,
      message: 'This channel is not working. Please try another channel.',
      showSpinner: false,
    });
    setCurrentSub('Stream unavailable - try another channel');
    showToast('This channel is not working - try another channel', 5500);
  }, [showToast]);

  const retryChannel = useCallback(
    (id) => {
      if (!retryMapRef.current[id]) retryMapRef.current[id] = 0;
      if (retryMapRef.current[id] >= 4) {
        if (curIdRef.current === id) showStreamFailure();
        return;
      }
      retryMapRef.current[id] += 1;
      showToast('Player not working - auto reloading stream...', 2000);
      retryTimerRef.current = setTimeout(() => {
        if (curIdRef.current === id && switchChannelRef.current) {
          switchChannelRef.current(id);
        }
      }, 400);
    },
    [showStreamFailure, showToast]
  );

  const armStallTimer = useCallback(
    (id, timeoutMs = 12000) => {
      if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
      stallTimerRef.current = setTimeout(() => {
        if (curIdRef.current !== id) return;
        retryChannel(id);
      }, timeoutMs);
    },
    [retryChannel]
  );

  const setStream = useCallback(
    (ch) => {
      const elRatio = playerRatioRef.current;
      if (!elRatio) return;
      setPhState((prev) => ({ ...prev, visible: false, showSpinner: true }));
      elRatio.classList.remove('is-iframe-active');

      const iframeOnly = ch.type === 'iframe';
      armStallTimer(ch.id, iframeOnly ? 12000 : 10000);

      LivePlayerCore.load(ch, {
        container: elRatio,
        lowLatency: lowLatRef.current,
        skipBuffer: iframeOnly,
        showBuffer: () => {},
        hideBuffer: () => {},
        onBeforeLoad: () => {
          armStallTimer(ch.id, iframeOnly ? 12000 : 10000);
        },
        onFragBuffered: () => {
          if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
          elRatio.classList.add('is-iframe-active');
          PerfController.onStreamStarted(elRatio);
        },
        onFatal: (c) => {
          retryChannel(c.id);
        },
        onLevelSwitch: () => {},
      });
    },
    [armStallTimer, retryChannel]
  );

  const switchChannel = useCallback(
    (id, skipScroll = false, overrideCh = null) => {
      setErrorVisible(false);
      if (overrideCh && overrideCh.id) {
        dynamicChannelsRef.current[overrideCh.id] = overrideCh;
      }
      const ch = overrideCh || findChannel(id);
      if (!ch) return;

      curIdRef.current = id;
      setActiveChannelId(id);
      retryMapRef.current[id] = 0;

      if (!isCarouselStreamId(id)) {
        setServerStripServers([]);
        setSelectedMatchKey(null);
      }

      const meta = ch._meta || getMeta(id, metaMapRef.current);
      const displayName = cleanChannelName(meta.name || ch.name || id);
      setCurrentTitle(displayName);
      setCurrentSub(`${meta.sub || 'Live Channel'} · HD Live`);
      setCurrentLogo(meta.logo || '/public/favicon.png');

      if (!skipScroll) {
        document.title = `Watch ${displayName} Live | PlayUp`;
        playerWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        setHomePageTitle();
      }

      setStream(ch);
      if (mobileFsRef.current) exitMobilePlayerFs();
    },
    [exitMobilePlayerFs, findChannel, setHomePageTitle, setStream]
  );

  switchChannelRef.current = switchChannel;

  const handleReload = useCallback(() => {
    if (!curIdRef.current) return;
    setTimeout(() => {
      if (curIdRef.current) switchChannel(curIdRef.current);
    }, 350);
  }, [switchChannel]);

  const handlePlayCarouselMatch = useCallback(
    (match, matchKey) => {
      if (!match || !Array.isArray(match.servers) || match.servers.length === 0) return;

      setSelectedMatchKey(matchKey);

      const preparedServers = match.servers.map((s) => {
        const chObj = {
          id: s.streamId,
          name: `${match.matchTitle} (${s.label})`,
          type: (s.chObj && s.chObj.type) || 'iframe',
          iframeSrc: s.playUrl || s.url,
          _meta: {
            name: `${match.matchTitle} - ${s.label}`,
            sub: match.tournamentName || 'Live Sports',
            logo: match.tournamentLogo || match.flagA || '/public/favicon.png',
          },
        };
        dynamicChannelsRef.current[s.streamId] = chObj;
        return { ...s, channelObj: chObj };
      });

      setServerStripServers(preparedServers);
      switchChannel(preparedServers[0].streamId, false, preparedServers[0].channelObj);
    },
    [switchChannel]
  );

  const handleSelectServer = useCallback(
    (server) => {
      if (!server || !server.streamId) return;
      switchChannel(server.streamId, false, server.channelObj);
    },
    [switchChannel]
  );

  const handleSelectChannel = useCallback(
    (id) => {
      switchChannel(id, false);
    },
    [switchChannel]
  );

  const handleSelectFeaturedStream = useCallback(
    (chObj) => {
      switchChannel(chObj.id, false, chObj);
    },
    [switchChannel]
  );

  const handleSelectSportsChannel = useCallback(
    (chObj) => {
      switchChannel(chObj.id, false, chObj);
    },
    [switchChannel]
  );

  usePlayerKeyboard({
    containerRef: playerRatioRef,
    onReload: handleReload,
    showToast,
    onToggleFullscreen: togglePlayerFullscreen,
    onToggleLowLatency: () => {
      lowLatRef.current = !lowLatRef.current;
      showToast(lowLatRef.current ? 'Low-latency ON - reloading' : 'Standard mode - reloading');
      setTimeout(handleReload, 400);
    },
  });

  useEffect(() => {
    PerfController.init({ playerEl: playerWrapRef.current });

    const onFullscreenChange = () => {
      if (fsSyncingRef.current) return;
      const active = Boolean(getFullscreenElement());
      document.documentElement.classList.toggle('is-fullscreen', active);
      setFsExitVisible(active || mobileFsRef.current);
      if (!active && mobileFsRef.current) exitMobilePlayerFs();
      if (active) PerfController.setStreaming(true);
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);

    // Optional Design.json token hydration (no-op if absent)
    fetch('/Design.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!d || !d.palette) return;
        const r = document.documentElement.style;
        if (d.palette.bg) r.setProperty('--bg', d.palette.bg);
        if (d.palette.highlight) r.setProperty('--highlight', d.palette.highlight);
        if (d.palette.text) r.setProperty('--text-1', d.palette.text);
        if (d.palette.sub) r.setProperty('--text-2', d.palette.sub);
        if (d.palette.cardBg) r.setProperty('--surface', d.palette.cardBg);
        if (d.palette.glassBorder) r.setProperty('--glass-border', d.palette.glassBorder);
        if (d.palette.blur) r.setProperty('--blur', d.palette.blur);
      })
      .catch(() => {});

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('mozfullscreenchange', onFullscreenChange);
      if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      document.documentElement.classList.remove('is-fullscreen', 'player-mobile-fs', 'perf-streaming', 'perf-iframe-active');
      document.body.style.overflow = '';
      PerfController.setStreaming(false);
      if (playerRatioRef.current) LivePlayerCore.destroy(playerRatioRef.current);
    };
  }, [exitMobilePlayerFs]);

  // Load Channels Directory + Initial Stream (?id= or FIRST_CHANNEL)
  useEffect(() => {
    let cancelled = false;
    const requestedId = searchParams.get('id');

    loadChannelsDirectory().then(({ channels: loadedList, metaMap: loadedMeta }) => {
      if (cancelled) return;
      const merged = loadedList.length > 0 ? loadedList : [FIRST_CHANNEL];
      channelsRef.current = merged;
      metaMapRef.current = loadedMeta;
      setChannels(merged);
      setMetaMap(loadedMeta);

      if (requestedId) {
        const lowerReq = requestedId.toLowerCase();
        const found = merged.find((c) => c.id.toLowerCase() === lowerReq);
        if (found) {
          switchChannel(found.id, true);
        } else {
          fetchStreamById(requestedId)
            .then((iframeSrc) => {
              if (cancelled) return;
              const dyn = {
                id: requestedId,
                name: requestedId.toUpperCase(),
                type: 'iframe',
                iframeSrc,
                _meta: { name: requestedId.toUpperCase(), sub: 'Live Stream' },
              };
              switchChannel(requestedId, true, dyn);
            })
            .catch(() => {
              if (cancelled) return;
              setErrorVisible(true);
              showIdlePlayer();
            });
        }
      } else if (merged.length > 0) {
        switchChannel(merged[0].id, true);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load Featured Matches, Star & Sony Sports, and all 6 Sports Carousels in parallel
  useEffect(() => {
    let cancelled = false;

    fetchFeaturedCricketMatches().then((matches) => {
      if (!cancelled) setFeaturedMatches(matches || []);
    });

    fetchSportsChannelsList().then((data) => {
      if (!cancelled) setSportsChannelsData(data || { channels: [] });
    });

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

  return (
    <div className="page-home">
      <BgGrid />
      <DevtoolsBlockOverlay open={dtOpen} />

      <div id="ks-toast" className={toastState.visible ? 'show' : ''}>
        {toastState.text}
      </div>

      <Navbar variant="home" />

      <Hero onSmoothScroll={smoothScrollTo} />

      <LivePlayer
        playerWrapRef={playerWrapRef}
        playerRatioRef={playerRatioRef}
        currentTitle={currentTitle}
        currentSub={currentSub}
        currentLogo={currentLogo}
        phState={phState}
        errorVisible={errorVisible}
        isMobileFs={isMobileFs}
        fsExitVisible={fsExitVisible}
        serverStripServers={serverStripServers}
        activeServerId={activeChannelId}
        onSelectServer={handleSelectServer}
        onReload={handleReload}
        onToggleFullscreen={togglePlayerFullscreen}
        onExitMobileFs={exitMobilePlayerFs}
        onSmoothScroll={smoothScrollTo}
      />

      <ChannelsDirectory
        channels={channels}
        metaMap={metaMap}
        activeChannelId={activeChannelId}
        featuredMatches={featuredMatches}
        onSelectChannel={handleSelectChannel}
        onSelectFeaturedStream={handleSelectFeaturedStream}
      />

      {SPORTS_CAROUSEL_APIS.map((cfg) => {
        const st = carouselsState[cfg.key] || { data: null, loading: true, error: false };
        return (
          <MatchCarouselSection
            key={cfg.key}
            config={cfg}
            data={st.data}
            loading={st.loading}
            error={st.error}
            selectedMatchKey={selectedMatchKey}
            onPlayMatch={handlePlayCarouselMatch}
            variant="home"
          />
        );
      })}

      <StarSportsSection
        data={sportsChannelsData}
        activeChannelId={activeChannelId}
        onSelectSportsChannel={handleSelectSportsChannel}
      />

      <div className="divider" />

      <FeaturesSection />

      <div className="divider" />

      <GlassCtaSection onSmoothScroll={smoothScrollTo} />

      <OneFlixFab />

      <div className="divider" />

      <Footer />

      <ShareSiteWidget />
    </div>
  );
}
