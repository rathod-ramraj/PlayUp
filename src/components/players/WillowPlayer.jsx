import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import OneFlixBadge from '../common/OneFlixBadge';
import PlayerLiveBadge from '../common/PlayerLiveBadge';
import { getDeviceTierProfile, injectFitButton, loadShaka, shakaErrStr } from '../../services/shakaLoader';

const DEFAULT_WILLOW_CHANNELS = [
  {
    name: 'Willow 1',
    manifest: 'https://abfjk4haaaaaaaamkitc5445rybm6.bia-cf.live.pv-cdn.net/iad-nitro/live/clients/dash/enc/r6vs6zdomz/out/v1/d34a7d179f4f49f2b2f08ec490165d8b/cenc.mpd',
    drmKeys: { '81cceef47300d899003a2dd4f80a0ec4': '0db92cc3f3a7b1c97af4aaef56d641ef' },
  },
  {
    name: 'Willow 2',
    manifest: 'https://abfjk4haaaaaaaamkitc5445rybm6.bia-cf.live.pv-cdn.net/iad-nitro/live/clients/dash/enc/mv8bhgey8i/out/v1/46e42bfd066b481c8bb856dfe5c2dc85/cenc.mpd',
    drmKeys: { cad7365855ea0ac0653144882a46e9a6: '0ee40359b01264cce5aac3140096c927' },
  },
  {
    name: 'Willow 3',
    manifest: 'https://abfjk4haaaaaaaamkitc5445rybm6.bia-cf.live.pv-cdn.net/iad-nitro/live/clients/dash/enc/6qhfwsk4zo/out/v1/0a7bd0ff80a74315834174393f370523/cenc.mpd',
    drmKeys: { ba4284442c87f52ddeaa95c65d236805: '56f0808d1f1fbfc0703b384081f1d340' },
  },
];

const WILLOW_API = 'https://sonujson-v5.pages.dev/Data/willow.json';
const WILLOW_API_FALLBACK = 'https://sonujson-v3.pages.dev/Data/willow.json';

function parseDrmKey(keyStr) {
  const out = {};
  if (!keyStr || typeof keyStr !== 'string') return out;
  keyStr.split(',').forEach((pair) => {
    const parts = pair.trim().split(':');
    if (parts.length >= 2) {
      out[parts[0].trim().toLowerCase()] = parts[1].trim().toLowerCase();
    }
  });
  return out;
}

export default function WillowPlayer() {
  const [searchParams] = useSearchParams();
  const pcRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const channelsRef = useRef(DEFAULT_WILLOW_CHANNELS);
  const stTmrRef = useRef(null);

  const [channels, setChannels] = useState(DEFAULT_WILLOW_CHANNELS);
  const [activeIdx, setActiveIdx] = useState(0);
  const [overlayVisible, setOverlayVisible] = useState(true);
  const [loadMsg, setLoadMsg] = useState('Loading');
  const [status, setStatus] = useState({ visible: false, type: 'ok', text: '' });

  // Gesture state refs
  const dimmerRef = useRef(null);
  const gestureOverlayRef = useRef(null);
  const leftPillRef = useRef(null);
  const leftFillRef = useRef(null);
  const leftTextRef = useRef(null);
  const rightPillRef = useRef(null);
  const rightFillRef = useRef(null);
  const rightTextRef = useRef(null);
  const [volLevel, setVolLevel] = useState(100);
  const [mutedState, setMutedState] = useState(false);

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

  const switchChannel = async (idx) => {
    const chList = channelsRef.current;
    if (!chList[idx]) return;
    setActiveIdx(idx);
    const ch = chList[idx];
    document.title = ch.name + ' HD Live';
    toast('Loading ' + ch.name, 'warn', 2500);
    try {
      if (playerRef.current) {
        playerRef.current.configure('drm.clearKeys', ch.drmKeys);
        await playerRef.current.load(ch.manifest);
        await videoRef.current?.play().catch(() => {});
        toast('Playing ' + ch.name, 'live', 3500);
      }
    } catch (err) {
      toast(shakaErrStr(err), 'err', 5000);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let player = null;
    let ui = null;
    let thermalTimer = null;

    async function boot() {
      const PROF = getDeviceTierProfile();
      let channelList = DEFAULT_WILLOW_CHANNELS;
      let startIdx = 0;

      const matchId = searchParams.get('id') || searchParams.get('match');
      const mpdParam = searchParams.get('mpd') || searchParams.get('stream');
      const keyParam = searchParams.get('key');
      const titleParam = searchParams.get('title') || searchParams.get('name');
      const sParam = searchParams.get('s') || searchParams.get('server') || searchParams.get('ch') || searchParams.get('channel');

      if (mpdParam) {
        channelList = [
          {
            name: titleParam || 'Main Stream',
            manifest: mpdParam,
            drmKeys: keyParam ? parseDrmKey(keyParam) : {},
          },
        ];
        if (titleParam) document.title = titleParam + ' HD Live';
      } else if (matchId) {
        try {
          setLoadMsg('Loading Match Details');
          let matchData = null;
          try {
            const r = await fetch(WILLOW_API, { cache: 'no-store' });
            if (r.ok) matchData = await r.json();
          } catch (_) {}
          if (!matchData) {
            try {
              const r2 = await fetch(WILLOW_API_FALLBACK, { cache: 'no-store' });
              if (r2.ok) matchData = await r2.json();
            } catch (_) {}
          }
          if (matchData && Array.isArray(matchData.Matches)) {
            const match = matchData.Matches.find((m) => m && String(m.id) === String(matchId));
            if (match && match.CnpTV && typeof match.CnpTV === 'object') {
              const drm = parseDrmKey(match.drm_key);
              const servers = [];
              Object.keys(match.CnpTV).forEach((k, idx) => {
                const sUrl = match.CnpTV[k];
                if (sUrl && typeof sUrl === 'string') {
                  let label = 'Server ' + (idx + 1);
                  if (k.includes('cloudfront')) label += ' (CF)';
                  else if (k.includes('fastly')) label += ' (Fastly)';
                  else if (k.includes('amazon')) label += ' (AWS)';
                  else if (k.includes('akamai')) label += ' (Akamai)';
                  servers.push({ name: label, manifest: sUrl, drmKeys: drm });
                }
              });
              if (servers.length > 0) {
                channelList = servers;
                if (match.event_name) document.title = match.event_name + ' HD Live';
              }
            }
          }
        } catch (e) {
          console.warn('Could not load match from willow.json:', e);
        }
      }

      if (sParam) {
        const pIdx = parseInt(sParam, 10);
        if (!Number.isNaN(pIdx) && pIdx >= 1 && pIdx <= channelList.length) {
          startIdx = pIdx - 1;
        }
      }

      if (cancelled) return;
      channelsRef.current = channelList;
      setChannels(channelList);
      setActiveIdx(startIdx);

      const shaka = await loadShaka({ version: '5.2.0' });
      if (cancelled) return;
      shaka.polyfill.installAll();
      if (!shaka.Player.isBrowserSupported()) {
        setLoadMsg('Browser Not Supported.');
        toast('Browser Not Supported.', 'err', 0);
        return;
      }

      const $pc = pcRef.current;
      const $vid = videoRef.current;
      if (!$pc || !$vid) return;

      player = new shaka.Player();
      playerRef.current = player;
      await player.attach($vid);

      ui = new shaka.ui.Overlay(player, $pc, $vid);
      ui.configure({
        controlPanelElements: ['play_pause', 'mute', 'volume', 'time_and_duration', 'spacer', 'quality', 'picture_in_picture', 'fullscreen'],
        seekBarColors: { base: '#828282', buffered: '#ffc336', played: '#1fc7ff' },
      });

      let injectCount = 0;
      const tryInject = () => {
        if (cancelled) return;
        if (injectControlsFn()) return;
        if (++injectCount < 5) setTimeout(tryInject, 150);
      };
      function injectControlsFn() {
        return injectFitButton($pc, $vid, { useSpBtnClass: true, showRatio: true });
      }
      tryInject();

      // Swipe gesture controls
      let currentBrightness = 100;
      let currentVolume = 100;
      let activeGesture = null;
      let hideLeftTimer = null;
      let hideRightTimer = null;

      function showIndicator(side) {
        const el = side === 'left' ? leftPillRef.current : rightPillRef.current;
        if (!el) return;
        el.classList.add('show');
        if (side === 'left' && hideLeftTimer) clearTimeout(hideLeftTimer);
        if (side === 'right' && hideRightTimer) clearTimeout(hideRightTimer);
      }

      function scheduleHideIndicator(side) {
        const timer = setTimeout(() => {
          const el = side === 'left' ? leftPillRef.current : rightPillRef.current;
          if (el) el.classList.remove('show');
        }, 700);
        if (side === 'left') hideLeftTimer = timer;
        else hideRightTimer = timer;
      }

      function setBrightness(val) {
        currentBrightness = Math.min(100, Math.max(0, val));
        if (dimmerRef.current) dimmerRef.current.style.opacity = (((100 - currentBrightness) / 100) * 0.88).toFixed(3);
        $vid.style.filter = 'brightness(' + Math.max(0.1, currentBrightness / 100) + ')';
        if (leftFillRef.current) leftFillRef.current.style.height = currentBrightness + '%';
        if (leftTextRef.current) leftTextRef.current.textContent = currentBrightness + '%';
        showIndicator('left');
      }

      function setVolume(val) {
        currentVolume = Math.min(100, Math.max(0, val));
        $vid.volume = currentVolume / 100;
        if (currentVolume > 0 && $vid.muted) $vid.muted = false;
        else if (currentVolume === 0 && !$vid.muted) $vid.muted = true;
        if (rightFillRef.current) rightFillRef.current.style.height = currentVolume + '%';
        if (rightTextRef.current) rightTextRef.current.textContent = currentVolume + '%';
        setVolLevel(currentVolume);
        setMutedState($vid.muted);
        showIndicator('right');
      }

      $vid.addEventListener('volumechange', () => {
        if (!activeGesture) {
          currentVolume = $vid.muted ? 0 : Math.round($vid.volume * 100);
          if (rightFillRef.current) rightFillRef.current.style.height = currentVolume + '%';
          if (rightTextRef.current) rightTextRef.current.textContent = currentVolume + '%';
          setVolLevel(currentVolume);
          setMutedState($vid.muted);
        }
      });

      const videoContainer = $pc.querySelector('.shaka-video-container') || $pc;
      if (videoContainer !== $pc) {
        if (dimmerRef.current && dimmerRef.current.parentNode !== videoContainer) videoContainer.appendChild(dimmerRef.current);
        if (gestureOverlayRef.current && gestureOverlayRef.current.parentNode !== videoContainer)
          videoContainer.appendChild(gestureOverlayRef.current);
      }

      let startX = 0;
      let startY = 0;
      let startVal = 0;
      let isTracking = false;
      let wasSwiping = false;

      const shouldIgnore = (target) =>
        !!(target &&
          target.closest(
            '.shaka-bottom-controls, .shaka-controls-button-panel, .shaka-overflow-menu, .shaka-play-button-container, .sp-btn, #ch-strip, #status, button, input'
          ));

      videoContainer.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length !== 1) {
            isTracking = false;
            return;
          }
          if (shouldIgnore(e.target)) return;
          const touch = e.touches[0];
          const rect = videoContainer.getBoundingClientRect();
          const x = touch.clientX - rect.left;
          startX = touch.clientX;
          startY = touch.clientY;
          activeGesture = null;
          isTracking = true;
          startVal = x < rect.width / 2 ? currentBrightness : currentVolume;
        },
        { passive: true }
      );

      videoContainer.addEventListener(
        'touchmove',
        (e) => {
          if (!isTracking || e.touches.length !== 1) return;
          const touch = e.touches[0];
          const deltaX = touch.clientX - startX;
          const deltaY = touch.clientY - startY;
          if (!activeGesture) {
            if (Math.abs(deltaY) > 8 && Math.abs(deltaY) > Math.abs(deltaX)) {
              const rect = videoContainer.getBoundingClientRect();
              const x = touch.clientX - rect.left;
              activeGesture = x < rect.width / 2 ? 'brightness' : 'volume';
            } else if (Math.abs(deltaX) > 10) {
              isTracking = false;
              return;
            }
          }
          if (activeGesture) {
            if (e.cancelable) e.preventDefault();
            const rect = videoContainer.getBoundingClientRect();
            const travel = Math.min(Math.max(rect.height * 0.55, 180), 320);
            const diff = (-(touch.clientY - startY) / travel) * 100;
            const newVal = Math.min(100, Math.max(0, Math.round(startVal + diff)));
            if (activeGesture === 'brightness') setBrightness(newVal);
            else if (activeGesture === 'volume') setVolume(newVal);
          }
        },
        { passive: false }
      );

      const endTouch = () => {
        if (activeGesture) {
          wasSwiping = true;
          setTimeout(() => {
            wasSwiping = false;
          }, 320);
          scheduleHideIndicator(activeGesture === 'brightness' ? 'left' : 'right');
          activeGesture = null;
        }
        isTracking = false;
      };

      videoContainer.addEventListener('touchend', endTouch, { passive: true });
      videoContainer.addEventListener('touchcancel', endTouch, { passive: true });
      videoContainer.addEventListener(
        'click',
        (e) => {
          if (wasSwiping) {
            e.stopPropagation();
            e.preventDefault();
            wasSwiping = false;
          }
        },
        true
      );

      const currentCh = channelList[startIdx];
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

      function buildCfg(idxOverride) {
        const effMaxH =
          thermalApplied && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
            ? Math.min(PROF.maxH, 720)
            : PROF.maxH;
        const restr = {};
        if (!restrictionsRelaxed) {
          if (effMaxH < 1080) restr.maxHeight = effMaxH;
          if (PROF.maxBw > 0) restr.maxBandwidth = PROF.maxBw;
        }
        const ch = channelsRef.current[idxOverride ?? startIdx] || currentCh;
        return {
          preferredAudioLanguage: '',
          preferredAudioCodecs: ['mp4a.40.2', 'mp4a.40.5', 'ac-3', 'ec-3', 'opus', 'flac'],
          drm: { clearKeys: ch.drmKeys },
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

      player.configure(buildCfg(startIdx));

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

      const unmuteOnce = () => {
        if ($vid && $vid.muted) $vid.muted = false;
      };
      $pc.addEventListener('pointerdown', unmuteOnce, { capture: true, once: true });
      $pc.addEventListener('click', unmuteOnce, { capture: true, once: true });
      $pc.addEventListener('keydown', unmuteOnce, { capture: true, once: true });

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
          const activeCh = channelsRef.current[startIdx];
          player.configure('drm.clearKeys', activeCh.drmKeys);
          await player.load(activeCh.manifest, resumeAt === null ? undefined : resumeAt);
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
            .load(channelsRef.current[startIdx].manifest, recoveryPoint === null ? undefined : recoveryPoint)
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
        toast(`Loading ${currentCh.name} · Please Wait`, 'warn', 0);
        await player.load(currentCh.manifest);
        setOverlayVisible(false);
        try {
          await $vid.play();
          toast(`Live · ${currentCh.name}`, 'live', 3500);
        } catch (_) {
          toast('Tap To Play / Unmute', 'ok', 4000);
        }
      } catch (_) {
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
        onBufResume();
      });
      $vid.addEventListener('canplay', () => {
        if (started && !bufState) return;
        if (started && !$vid.paused) onBufResume();
      });
    }

    boot();

    return () => {
      cancelled = true;
      if (thermalTimer) clearInterval(thermalTimer);
      if (stTmrRef.current) clearTimeout(stTmrRef.current);
      if (ui) ui.destroy().catch(() => {});
      if (player) player.destroy().catch(() => {});
    };
  }, [searchParams]);

  return (
    <div className="page-willow">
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
        <p id="loadMsg" hidden>
          {loadMsg}
        </p>
      </div>

      {/* Willow Channel Switcher Pills */}
      <div
        id="ch-strip"
        role="tablist"
        aria-label="Select Willow Channel"
        style={{ display: channels.length <= 1 ? 'none' : 'flex' }}
      >
        {channels.map((ch, i) => (
          <button
            key={ch.name + i}
            type="button"
            className={`ch-tab${i === activeIdx ? ' active' : ''}`}
            data-index={i}
            role="tab"
            aria-selected={i === activeIdx ? 'true' : 'false'}
            onClick={() => {
              if (i !== activeIdx && channels[i]) switchChannel(i);
            }}
          >
            <span className="ch-tab-dot" />
            {ch.name || `Server ${i + 1}`}
          </button>
        ))}
      </div>

      <div id="status" className={`${status.visible ? 'show ' : ''}${status.type}`}>
        <span className="st-dot" />
        <span>{status.text}</span>
      </div>

      <div id="pc" ref={pcRef} style={{ display: 'flex' }}>
        <OneFlixBadge />
        <PlayerLiveBadge />
        <div id="brightness-dimmer" ref={dimmerRef} />
        <video
          id="v"
          ref={videoRef}
          autoPlay
          playsInline
          preload="auto"
          muted
        />
        <div id="gesture-overlay" className="gesture-overlay" ref={gestureOverlayRef}>
          <div id="gesture-indicator-left" className="gesture-pill left" ref={leftPillRef}>
            <div className="gesture-icon" id="gesture-icon-left">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            </div>
            <div className="gesture-bar-track">
              <div className="gesture-bar-fill" id="gesture-fill-left" ref={leftFillRef} style={{ height: '100%' }} />
            </div>
            <div className="gesture-text" id="gesture-text-left" ref={leftTextRef}>
              100%
            </div>
          </div>
          <div id="gesture-indicator-right" className="gesture-pill right" ref={rightPillRef}>
            <div className="gesture-icon" id="gesture-icon-right">
              {mutedState || volLevel === 0 ? (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : volLevel < 50 ? (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </div>
            <div className="gesture-bar-track">
              <div className="gesture-bar-fill" id="gesture-fill-right" ref={rightFillRef} style={{ height: '100%' }} />
            </div>
            <div className="gesture-text" id="gesture-text-right" ref={rightTextRef}>
              100%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
