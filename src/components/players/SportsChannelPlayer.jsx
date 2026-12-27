import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import OneFlixBadge from '../common/OneFlixBadge';
import PlayerLiveBadge from '../common/PlayerLiveBadge';
import { fetchSportsChannelsList } from '../../services/sportsApi';
import { getDeviceTierProfile, injectFitButton, loadShaka, shakaErrStr } from '../../services/shakaLoader';

function rawCookie(c) {
  return c && c.startsWith('__hdnea__=') ? c.slice(10) : c || '';
}

function withCookie(u, r) {
  if (!u || !r) return u;
  if (u.includes('__hdnea__')) return u;
  return u + (u.includes('?') ? '&' : '?') + '__hdnea__=' + r;
}

function normalizeKidKey(kid, key) {
  if (typeof kid !== 'string' || typeof key !== 'string' || !kid.trim() || !key.trim()) return null;
  return { kid: kid.trim().toLowerCase(), key: key.trim().toLowerCase() };
}

function addKeyEntries(out, list) {
  if (!Array.isArray(list) || list.length === 0) return false;
  list.forEach((entry) => {
    if (typeof entry === 'string') {
      const parts = entry.split(':');
      if (parts.length < 2) return;
      const pair = normalizeKidKey(parts[0], parts[1]);
      if (pair) out[pair.kid] = pair.key;
      return;
    }
    if (entry && typeof entry === 'object') {
      const pair = normalizeKidKey(entry.kid || entry.keyId || entry.key_id, entry.key);
      if (pair) out[pair.kid] = pair.key;
    }
  });
  return Object.keys(out).length > 0;
}

function buildClearKeys(ch) {
  const out = {};
  if (!ch || typeof ch !== 'object') return out;
  if (addKeyEntries(out, ch.sonuxs)) return out;
  if (addKeyEntries(out, ch.key)) return out;
  if (addKeyEntries(out, ch.drmKeys)) return out;
  if (ch.key && typeof ch.key === 'object' && !Array.isArray(ch.key)) {
    Object.entries(ch.key).forEach(([k, v]) => {
      const pair = normalizeKidKey(k, v);
      if (pair) out[pair.kid] = pair.key;
    });
    if (Object.keys(out).length > 0) return out;
  }
  const single = normalizeKidKey(ch.key_id, ch.key);
  if (single) out[single.kid] = single.key;
  return out;
}

export default function SportsChannelPlayer() {
  const [searchParams] = useSearchParams();
  const chId = searchParams.get('id') || '';

  const pcRef = useRef(null);
  const videoRef = useRef(null);
  const stTmrRef = useRef(null);

  const [overlayVisible, setOverlayVisible] = useState(true);
  const [loadMsg, setLoadMsg] = useState('Loading');
  const [status, setStatus] = useState({ visible: false, type: 'ok', text: '' });
  const [directoryChannels, setDirectoryChannels] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [playerActive, setPlayerActive] = useState(false);

  const toast = (msg, type = 'ok', dur = 4000) => {
    setStatus({ visible: true, type, text: msg });
    if (stTmrRef.current) {
      clearTimeout(stTmrRef.current);
      stTmrRef.current = null;
    }
    if (dur !== 0) {
      stTmrRef.current = setTimeout(() => {
        setStatus((prev) => ({ ...prev, visible: false }));
        stTmrRef.current = null;
      }, dur);
    }
  };

  const filteredDirectory = useMemo(() => {
    if (!directoryChannels) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return directoryChannels;
    return directoryChannels.filter((ch) => String(ch.name || '').toLowerCase().includes(q));
  }, [directoryChannels, searchQuery]);

  useEffect(() => {
    let cancelled = false;
    let player = null;
    let ui = null;
    let thermalTimer = null;

    async function loadData() {
      const d = await fetchSportsChannelsList();
      if (!d || !Array.isArray(d.channels) || !d.channels.length) {
        throw new Error('empty');
      }
      return d;
    }

    async function start() {
      setPlayerActive(false);
      setDirectoryChannels(null);
      setOverlayVisible(true);
      setLoadMsg('Fetching Channels');

      let data;
      try {
        data = await loadData();
      } catch (_) {
        if (cancelled) return;
        setLoadMsg('Connection Error. Please Check Your Internet.');
        setOverlayVisible(true);
        toast('Connection Error. Please Check Your Internet.', 'err', 0);
        return;
      }
      if (cancelled) return;

      if (!chId) {
        setOverlayVisible(false);
        setDirectoryChannels(data.channels);
        return;
      }

      const ch =
        data.channels.find((c) => c && c.id === chId) ||
        data.channels.find((c) => c && String(c.id).toLowerCase() === chId.toLowerCase());
      if (!ch) {
        setLoadMsg('Channel Not Found.');
        setOverlayVisible(true);
        toast('Channel Not Found.', 'err', 0);
        return;
      }

      document.title = ch.name || 'Live Sports';
      setPlayerActive(true);

      let shaka;
      try {
        shaka = await loadShaka({ version: '5.2.0' });
      } catch (_) {
        if (cancelled) return;
        setOverlayVisible(false);
        toast('Failed To Load Player Library', 'err', 0);
        return;
      }
      if (cancelled) return;
      shaka.polyfill.installAll();
      if (!shaka.Player.isBrowserSupported()) {
        setLoadMsg('Browser Not Supported.');
        setOverlayVisible(true);
        toast('Browser Not Supported.', 'err', 0);
        return;
      }

      const $pc = pcRef.current;
      const $vid = videoRef.current;
      if (!$pc || !$vid) return;

      const PROF = getDeviceTierProfile();
      const localPlayer = new shaka.Player();
      try {
        await localPlayer.attach($vid);
        if (cancelled) {
          localPlayer.destroy().catch(() => {});
          return;
        }
        ui = new shaka.ui.Overlay(localPlayer, $pc, $vid);
      } catch (_) {
        localPlayer.destroy().catch(() => {});
        if (cancelled) return;
        setOverlayVisible(false);
        toast('Failed To Initialize Player', 'err', 0);
        return;
      }
      player = localPlayer;
      ui.configure({
        controlPanelElements: ['play_pause', 'mute', 'volume', 'time_and_duration', 'spacer', 'quality', 'picture_in_picture', 'fullscreen'],
        seekBarColors: { base: '#828282', buffered: '#ffc336', played: '#1fc7ff' },
      });

      let injectCount = 0;
      const tryInject = () => {
        if (cancelled) return;
        if (injectFitButton($pc, $vid, { useSpBtnClass: true, showRatio: true })) return;
        if (++injectCount < 5) setTimeout(tryInject, 150);
      };
      tryInject();

      let cookie = ch.cookie;
      let raw = rawCookie(cookie);
      let url = ch.stream_url;
      let drmKeys = buildClearKeys(ch);

      if (Object.keys(drmKeys).length === 0) {
        setOverlayVisible(false);
        toast('No DRM Keys · Stream Blocked', 'err', 0);
        return;
      }

      let restrictionsRelaxed = false;
      let thermalApplied = false;
      const sessionStart = Date.now();

      thermalTimer = setInterval(() => {
        if (Date.now() - sessionStart < 60 * 60 * 1000) return;
        clearInterval(thermalTimer);
        if (thermalApplied) return;
        thermalApplied = true;
        try {
          player.configure('streaming.bufferBehind', 8);
          if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
            player.configure('abr.restrictions.maxHeight', Math.min(PROF.maxH, 720));
          }
        } catch (_) {}
      }, 60000);

      function buildCfg() {
        const effMaxH =
          thermalApplied && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
            ? Math.min(PROF.maxH, 720)
            : PROF.maxH;
        const restr = {};
        if (!restrictionsRelaxed) {
          if (effMaxH < 1080) restr.maxHeight = effMaxH;
          if (PROF.maxBw > 0) restr.maxBandwidth = PROF.maxBw;
        }
        return {
          preferredAudioLanguage: '',
          preferredAudioCodecs: ['mp4a.40.2', 'mp4a.40.5', 'ac-3', 'ec-3', 'opus', 'flac'],
          drm: { clearKeys: drmKeys },
          manifest: {
            defaultPresentationDelay: 4,
            ignoreTextStreamFailures: true,
            retryParameters: { maxAttempts: 5, baseDelay: 500, backoffFactor: 2, fuzzFactor: 0.5, timeout: 30000 },
          },
          streaming: {
            lowLatencyMode: false,
            bufferingGoal: PROF.buf,
            rebufferingGoal: PROF.reBuf,
            bufferBehind: PROF.behind,
            safeSeekOffset: 4,
            stallEnabled: true,
            stallThreshold: 1,
            stallSkip: 0.3,
            inaccurateManifestTolerance: 0,
            retryParameters: { maxAttempts: 5, baseDelay: 500, backoffFactor: 2, fuzzFactor: 0.5, timeout: 30000 },
          },
          abr: { enabled: true, defaultBandwidthEstimate: PROF.bwEst, switchInterval: 4, restrictions: restr },
        };
      }

      player.configure(buildCfg());

      let audioFixed = false;
      player.addEventListener('trackschanged', () => {
        if (audioFixed) return;
        const langs = player.getAudioLanguages();
        if (!langs || !langs.length) return;
        try {
          player.selectAudioLanguage(langs[0]);
          audioFixed = true;
        } catch (_) {}
      });

      const T = shaka.net.NetworkingEngine.RequestType;
      player.getNetworkingEngine().registerRequestFilter((type, req) => {
        req.headers['Referer'] = 'https://www.jiotv.com/';
        req.headers['User-Agent'] =
          'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
        req.headers['Cookie'] = cookie;
        if (type === T.MANIFEST || type === T.SEGMENT) {
          req.uris = req.uris.map((u) => withCookie(u, raw));
        }
      });

      let refreshing = false;
      let retries = 0;
      let lastTry = 0;
      let started = false;
      let stallTmr = null;
      let bufState = false;
      let lastCurr = 0;
      const seekState = { active: false, wantsDvr: false, target: null, timer: null };

      const clearStallTimer = () => {
        if (stallTmr) {
          clearTimeout(stallTmr);
          stallTmr = null;
        }
      };
      const clearBuf = () => {
        bufState = false;
        clearStallTimer();
      };
      const getSeekRange = () => {
        try {
          const range = player.seekRange();
          if (range && Number.isFinite(range.start) && Number.isFinite(range.end) && range.end > range.start) return range;
        } catch (_) {}
        return null;
      };
      const isDvrPosition = (time) => {
        const range = getSeekRange();
        return !!range && Number.isFinite(time) && time < range.end - 7;
      };
      const rememberPosition = () => {
        const time = $vid.currentTime;
        if (isDvrPosition(time)) {
          seekState.wantsDvr = true;
          seekState.target = time;
        } else {
          seekState.wantsDvr = false;
          seekState.target = null;
        }
      };
      const restoreDvrPosition = (time) => {
        const range = getSeekRange();
        if (!range || !Number.isFinite(time)) return false;
        const lower = Math.min(range.end - 0.25, range.start + 0.25);
        const upper = Math.max(lower, range.end - 0.75);
        const target = Math.min(Math.max(time, lower), upper);
        try {
          $vid.currentTime = target;
          seekState.wantsDvr = true;
          seekState.target = target;
          return Math.abs(target - time) < 1;
        } catch (_) {
          return false;
        }
      };
      const bufferingMessage = () =>
        seekState.wantsDvr || seekState.active ? 'Loading Replay · Please Wait' : 'Buffering · Fetching Segments';
      const onBufResume = () => {
        if (!bufState) return;
        const wasDvr = seekState.wantsDvr;
        clearBuf();
        if (!refreshing) toast(wasDvr ? 'Replay · Playing Behind Live' : 'On Air · Stream Active', wasDvr ? 'ok' : 'live', 2600);
      };

      async function reload() {
        const now = Date.now();
        if (refreshing || now - lastTry < 1500) return;
        if (retries >= 5) {
          toast('Stream Unavailable · Max Retries Reached', 'err', 0);
          return;
        }
        rememberPosition();
        const resumeAt = seekState.wantsDvr ? seekState.target : null;
        refreshing = true;
        lastTry = now;
        retries++;
        clearStallTimer();
        toast(resumeAt !== null ? `Reconnecting Replay · Attempt ${retries} Of 5` : `Reconnecting · Attempt ${retries} Of 5`, 'warn', 0);
        try {
          const d = await loadData();
          if (cancelled) return;
          const fresh =
            d.channels.find((c) => c && c.id === ch.id) ||
            d.channels.find((c) => c && String(c.id).toLowerCase() === String(ch.id).toLowerCase());
          if (!fresh) throw new Error('missing');
          const freshKeys = buildClearKeys(fresh);
          if (Object.keys(freshKeys).length === 0) throw new Error('no_keys');
          cookie = fresh.cookie;
          raw = rawCookie(cookie);
          drmKeys = freshKeys;
          url = fresh.stream_url;
          audioFixed = false;
          bufState = false;
          lastCurr = 0;
          player.configure(buildCfg());
          await player.load(url, resumeAt === null ? undefined : resumeAt);
          const restored = resumeAt === null ? false : restoreDvrPosition(resumeAt);
          await $vid.play().catch(() => {});
          retries = 0;
          if (resumeAt !== null && !restored) toast('Replay Position Expired · Starting At Earliest Available', 'ok', 4000);
          else toast(resumeAt !== null ? 'Replay · Resuming Selected Position' : 'On Air · Stream Active', resumeAt !== null ? 'ok' : 'live', 4000);
        } catch (_) {
          setTimeout(reload, Math.min(1000 * Math.pow(2, retries - 1), 8000));
        } finally {
          refreshing = false;
        }
      }

      const scheduleRecovery = (delay) => {
        clearStallTimer();
        stallTmr = setTimeout(() => {
          stallTmr = null;
          if (!refreshing && started && !$vid.paused && !seekState.active) reload();
        }, delay);
      };

      const unmuteOnce = () => {
        $vid.muted = false;
      };
      $pc.addEventListener('pointerdown', unmuteOnce, { capture: true, once: true });
      $pc.addEventListener('click', unmuteOnce, { capture: true, once: true });
      $pc.addEventListener('keydown', unmuteOnce, { capture: true, once: true });

      const RECOVERABLE = [1001, 1002, 1003, 4012, 6006, 6007, 7000, 7001, 7002];
      player.addEventListener('error', (ev) => {
        const err = ev.detail;
        const code = err && err.code;
        if (code === 4014 && !restrictionsRelaxed) {
          rememberPosition();
          const recoveryPoint = seekState.wantsDvr ? seekState.target : null;
          restrictionsRelaxed = true;
          refreshing = true;
          player.configure(buildCfg());
          toast('Adjusting Stream Quality', 'warn', 2000);
          player
            .load(url, recoveryPoint === null ? undefined : recoveryPoint)
            .then(() => {
              if (recoveryPoint !== null) restoreDvrPosition(recoveryPoint);
              return $vid.play();
            })
            .then(() =>
              toast(
                recoveryPoint !== null ? 'Replay · Playing Behind Live' : 'On Air · Stream Active',
                recoveryPoint !== null ? 'ok' : 'live',
                4000
              )
            )
            .catch(() => {
              refreshing = false;
              reload();
            })
            .finally(() => {
              refreshing = false;
            });
          return;
        }
        if (RECOVERABLE.includes(code)) {
          bufState = true;
          toast(bufferingMessage(), 'warn', 0);
          if (!seekState.active) scheduleRecovery(1500);
        } else {
          toast(shakaErrStr(err), 'err', 6000);
        }
      });

      try {
        setLoadMsg('Loading Stream');
        toast('Loading Stream · Please Wait', 'warn', 0);
        await player.load(url);
        if (cancelled) return;
        setOverlayVisible(false);
        $vid.play().then(
          () => toast('On Air · Stream Active', 'live', 3500),
          () => toast('Ready · Tap Play To Start', 'ok', 5000)
        );
      } catch (_) {
        if (cancelled) return;
        setOverlayVisible(false);
        toast('Connection Error · Retrying Now', 'warn', 0);
        setTimeout(reload, 1500);
        return;
      }

      $vid.addEventListener('seeking', () => {
        seekState.active = true;
        if (seekState.timer) clearTimeout(seekState.timer);
        rememberPosition();
        clearStallTimer();
        if (started && !$vid.paused) {
          bufState = true;
          toast(bufferingMessage(), 'warn', 0);
        }
      });
      $vid.addEventListener('seeked', () => {
        rememberPosition();
        if (seekState.timer) clearTimeout(seekState.timer);
        seekState.timer = setTimeout(() => {
          seekState.active = false;
          seekState.timer = null;
          if (bufState && started && !$vid.paused) scheduleRecovery(5000);
        }, 7000);
        if ($vid.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !$vid.paused) onBufResume();
      });
      $vid.addEventListener('timeupdate', () => {
        if ($vid.paused || $vid.ended || !started || refreshing) return;
        const time = $vid.currentTime;
        if (time > lastCurr + 0.01) {
          lastCurr = time;
          onBufResume();
        }
      });
      $vid.addEventListener('waiting', () => {
        if (refreshing || $vid.paused) return;
        bufState = true;
        toast(bufferingMessage(), 'warn', 0);
        if (!started || seekState.active) return;
        scheduleRecovery(9000);
      });
      $vid.addEventListener('stalled', () => {
        if (refreshing || $vid.paused) return;
        bufState = true;
        toast(bufferingMessage(), 'warn', 0);
        if (!started || seekState.active) return;
        scheduleRecovery(9000);
      });
      $vid.addEventListener('playing', () => {
        started = true;
        if (!audioFixed) {
          const langs = player.getAudioLanguages();
          if (langs && langs.length) {
            try {
              player.selectAudioLanguage(langs[0]);
              audioFixed = true;
            } catch (_) {}
          }
        }
        onBufResume();
      });
      $vid.addEventListener('canplay', () => {
        if (started && !bufState) return;
        if (started && !$vid.paused) onBufResume();
      });
    }

    start();

    return () => {
      cancelled = true;
      if (thermalTimer) clearInterval(thermalTimer);
      if (stTmrRef.current) clearTimeout(stTmrRef.current);
      if (ui) ui.destroy().catch(() => {});
      if (player) player.destroy().catch(() => {});
    };
  }, [chId]);

  return (
    <div className="page-sports">
      <div id="overlay" style={{ display: overlayVisible ? 'flex' : 'none' }}>
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Loading">
          <defs>
            <linearGradient id="loadingGradient" x1="18" y1="78" x2="82" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#d21cff" stopOpacity="0.25" />
              <stop offset="0.18" stopColor="#b624ff" stopOpacity="0.68" />
              <stop offset="0.43" stopColor="#7045ff" />
              <stop offset="0.72" stopColor="#287bff" />
              <stop offset="1" stopColor="#087cff" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r="34"
            stroke="url(#loadingGradient)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="178 36"
            transform="rotate(-40 50 50)"
          />
        </svg>
        <p
          id="loadMsg"
          hidden={
            !loadMsg ||
            loadMsg === 'Loading' ||
            loadMsg === 'Fetching Channels' ||
            loadMsg === 'Loading Stream'
          }
          style={{ marginTop: 14 }}
        >
          {loadMsg}
        </p>
      </div>

      <div id="status" className={`${status.visible ? 'show ' : ''}${status.type}`}>
        <span className="st-dot" />
        <span>{status.text}</span>
      </div>

      {directoryChannels && (
        <div id="channel-list" aria-label="Channel selection" style={{ display: 'block' }}>
          <main className="channel-shell">
            <header className="channel-header">
              <div>
                <p className="channel-kicker">Live Channel Directory</p>
                <h1 id="ch-title">Select a channel</h1>
                <p className="channel-copy">Choose a live stream to begin watching.</p>
              </div>
              <span id="ch-count" aria-live="polite">
                {filteredDirectory.length} {filteredDirectory.length === 1 ? 'channel' : 'channels'}
              </span>
            </header>
            <label className="channel-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="m16 16 4 4" />
              </svg>
              <input
                id="channel-search"
                type="search"
                placeholder="Search channels"
                autoComplete="off"
                spellCheck="false"
                aria-label="Search channels"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>
            <div id="ch-grid" role="list" aria-label="Available channels">
              {filteredDirectory.map((ch, i) => (
                <Link
                  key={ch.id}
                  className="ch-card"
                  to={`/cricket/sports.html?id=${encodeURIComponent(ch.id)}`}
                  role="listitem"
                >
                  <span className="ch-num">{i + 1}</span>
                  <span className="ch-name">{ch.name || 'Untitled channel'}</span>
                </Link>
              ))}
            </div>
            <p id="ch-empty" hidden={filteredDirectory.length !== 0}>
              No channels match your search.
            </p>
            <footer className="project-notice" aria-labelledby="project-notice-title">
              <p className="project-notice-label">Open-source client interface</p>
              <h2 id="project-notice-title">Built for self-hosting and embedding.</h2>
              <p>
                The source code for this interface is available under the{' '}
                <a href="LICENSE" target="_blank" rel="noopener noreferrer">
                  MIT License
                </a>
                . You may use, copy, modify, distribute, sublicense, and embed the code in your own projects,
                provided that the license notice is retained.
              </p>
              <details>
                <summary>Embedding and content notice</summary>
                <div>
                  <p>
                    This page is a client-side interface. It does not store or host video or audio files on the server
                    that delivers the interface. When a channel is selected, the visitor&apos;s browser connects directly
                    to the remote source configured for that channel.
                  </p>
                  <p>
                    Remote streams, metadata, trademarks, and third-party services remain the responsibility of their
                    respective owners. Their availability online does not grant a right to reproduce, distribute, or
                    embed them.
                  </p>
                  <p>
                    Anyone deploying this interface is responsible for using only sources they are authorized to
                    access and embed, following provider terms, respecting regional restrictions, and complying with
                    applicable law.
                  </p>
                </div>
              </details>
            </footer>
          </main>
        </div>
      )}

      <div id="pc" ref={pcRef} style={{ display: playerActive ? 'flex' : 'none' }}>
        <OneFlixBadge />
        <PlayerLiveBadge />
        <video id="v" ref={videoRef} playsInline preload="none" muted />
      </div>
    </div>
  );
}
