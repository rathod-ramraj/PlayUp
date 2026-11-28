import { useEffect, useRef, useState } from 'react';
import OneFlixBadge from '../common/OneFlixBadge';
import PlayerLiveBadge from '../common/PlayerLiveBadge';
import { injectFitButton, loadShaka } from '../../services/shakaLoader';

export const COOKIE_SHAKA_PRESETS = {
  eng: {
    variant: 'red',
    cookieApiUrl: 'https://allrounder2-0.pages.dev/api/sony-3.json',
    streamUrl: 'https://jiotvpllive.cdn.jio.com/bpk-tv/Star_Sports_HD1_BTS/WDVLive/index.mpd',
    keys: [
      '45825561f4ef516691a9e16d1d35dd1d:3951fe7fbf4b0b33e6246fc401f76797',
      'bf95222d9be85d85a91281e796e99481:bc932276031b3e63758cf67b147c3557',
      'f217e9fe133e5b948c323abef1e39b47:63640dc4430d14003def0c97a2dbab4d',
      'eda3132244745c10920b01536bc8a75b:2b5f8bdba279032943a040078bb22b35',
      '06dd6287c4b956419d15d6c8e513aeed:a82d6b850b5c281c0054fc6d55e1c6ba',
    ],
    redConfig: true,
  },
  ssphd2: {
    variant: 'red',
    cookieApiUrl: 'https://allrounder2-0.pages.dev/api/Hindi.json',
    streamUrl: 'https://jiotvpllive.cdn.jio.com/bpk-tv/Star_Sports_HD1_Hindi_BTS/WDVLive/index.mpd',
    keys: [
      'a1ce6b9514f35174bda80ddd425bfd88:5c5e158724eced92f92ca8286fb28fd9',
      'dd2fa604afc45e528f8a2283bf3cb628:bf01e6e8ff74797fb5215fead779e8b9',
      '209975f6753d5de1ac26d604dace5313:1c54093eff75aeeccd30ebbc53c0e5a3',
      '7bdccdb3dd015c37a0c3bd70675c8e4c:6f1b59376090d1f7ce33cbd264e87c36',
      '11073b8f426e5092a2effada3bfaf721:5d1c59a8052956bd056810f260161e5f',
    ],
    redConfig: true,
  },
  sonyLivHin: {
    variant: 'cyan',
    cookieApiUrl: 'https://allrounder2-0.pages.dev/api/hindi.json',
    streamUrl: 'https://jiotvpllive.cdn.jio.com/bpk-tv/SonySportsTen3HinHDSTB_BTS/WDVLive/index.mpd',
    keys: [
      'c20ba4e9d0635bab9f17b177f0d91039:fcb4a266539ac7b03ef02c5600c5598d',
      'c592c427c0d35e9a8ad88cdcb76a16c1:8ecb737e4015c22451d6c14fe37e9e15',
      '10f4930166fa5b6ab5d71a4a978bdfac:9dfa22aa4d6a3d820101f59013de0236',
      '140edf90fa0b5c99864f2442df4df535:991b51ed2e690c96163a31ae4a6f6452',
      'e392571e46bd5461854986ae9e58083d:1167c024aa8bbad2c1beaf218cfeec11',
    ],
    redConfig: false,
  },
  sonyLivtel: {
    variant: 'cyan',
    cookieApiUrl: 'https://allrounder2-0.pages.dev/api/tel.json',
    streamUrl: 'https://jiotvpllive.cdn.jio.com/bpk-tv/SonySportsTen4TelSTB_BTS/WDVLive/index.mpd',
    keys: [
      '1ad58b00412951e6a2e0498854ac71ef:311f42432c82b6f8a0a3fca8c5c6db7b',
      'b874de344b6b596084dde9554cc863cf:e630107f55cf046dd13b6d3618253221',
      'f3417cda6d2651bc9b0cbb47f4e9a39b:3444ac2415b9862c5a2dcdea8daf6803',
      '9f4968b7111c582296ecf88c671019f7:cf581a247a800af4c6e75bf53bd82e11',
      '5332469ebb4f533f926329e8ace88cb6:8982f5c47820ad584f05f53ee8955a97',
    ],
    redConfig: false,
  },
};

function buildClearKeys(list) {
  const out = {};
  (list || []).forEach((entry) => {
    let kid;
    let key;
    if (typeof entry === 'string') {
      const p = entry.split(':');
      kid = p[0];
      key = p[1];
    } else if (entry && typeof entry === 'object') {
      kid = entry.kid || entry.keyId;
      key = entry.key;
    }
    if (kid && key) {
      out[String(kid).trim().toLowerCase()] = String(key).trim().toLowerCase();
    }
  });
  return out;
}

export default function CookieShakaPlayer({ preset }) {
  const cfg = COOKIE_SHAKA_PRESETS[preset];
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const statusTimerRef = useRef(null);
  const [status, setStatus] = useState({ visible: false, type: 'live', text: 'Live' });

  const showStatus = (msg, type = 'live', dur = 4000) => {
    setStatus({ visible: true, type, text: msg || 'Live' });
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    if (dur !== 0) {
      statusTimerRef.current = setTimeout(() => {
        setStatus((prev) => ({ ...prev, visible: false }));
        statusTimerRef.current = null;
      }, dur);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let player = null;
    let ui = null;

    async function fetchCookieFromApi() {
      showStatus('Fetching cookie…', 'warn', 0);
      const resp = await fetch(cfg.cookieApiUrl, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const cookie = (data.cookie || '').trim();
      if (!cookie) throw new Error('No cookie field in response');
      return cookie;
    }

    async function start() {
      try {
        const shaka = await loadShaka({ version: '4.16.2' });
        if (cancelled) return;
        shaka.polyfill.installAll();
        if (!shaka.Player.isBrowserSupported()) {
          showStatus('Browser Not Supported', 'err', 0);
          return;
        }

        const video = videoRef.current;
        const container = containerRef.current;
        if (!video || !container) return;

        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');

        let cookieValue;
        try {
          cookieValue = await fetchCookieFromApi();
        } catch (_) {
          showStatus('Cookie fetch failed', 'err', 0);
          return;
        }
        if (cancelled) return;

        player = new shaka.Player();
        await player.attach(video);
        ui = new shaka.ui.Overlay(player, container, video);

        ui.configure({
          addBigPlayButton: true,
          controlPanelElements: cfg.redConfig
            ? ['play_pause', 'time_and_duration', 'mute', 'spacer', 'quality', 'picture_in_picture', 'fullscreen']
            : ['play_pause', 'mute', 'time_and_duration', 'spacer', 'quality', 'picture_in_picture', 'fullscreen'],
          seekBarColors: cfg.redConfig
            ? { base: '#828282', buffered: '#ffc336', played: '#ff0000' }
            : { base: '#828282', buffered: '#ffc336', played: '#1fc7ff' },
        });

        let injectCount = 0;
        const tryInject = () => {
          if (cancelled) return;
          if (injectFitButton(container, video, { useSpBtnClass: false, showRatio: true })) return;
          if (++injectCount < 8) setTimeout(tryInject, 150);
        };
        tryInject();

        const clearKeys = buildClearKeys(cfg.keys);
        if (Object.keys(clearKeys).length === 0) {
          showStatus('No DRM keys configured', 'err', 0);
          return;
        }

        if (cfg.redConfig) {
          player.configure({
            drm: { clearKeys },
            manifest: { defaultPresentationDelay: 6, dash: { autoCorrectDrift: true } },
            streaming: {
              lowLatencyMode: false,
              bufferingGoal: 15,
              rebufferingGoal: 2,
              bufferBehind: 30,
              jumpLargeGaps: true,
              safeSeekOffset: 5,
            },
          });
        } else {
          player.configure({
            drm: { clearKeys },
            manifest: { defaultPresentationDelay: 5 },
            streaming: { lowLatencyMode: true, bufferingGoal: 10, rebufferingGoal: 2, safeSeekOffset: 5 },
          });
        }

        player.getNetworkingEngine().registerRequestFilter((type, request) => {
          request.headers['Referer'] = 'https://www.jiotv.com/';
          request.headers['User-Agent'] = 'plaYtv/7.1.5 (Linux;Android 13) ExoPlayerLib/2.11.6';
          request.headers['Cookie'] = cookieValue;
          const urlCookie = cookieValue.startsWith('__hdnea__=') ? cookieValue.slice(10) : cookieValue;
          if (
            (type === shaka.net.NetworkingEngine.RequestType.MANIFEST ||
              type === shaka.net.NetworkingEngine.RequestType.SEGMENT) &&
            !request.uris[0].includes('__hdnea__')
          ) {
            const sep = request.uris[0].includes('?') ? '&' : '?';
            request.uris[0] += sep + '__hdnea__=' + urlCookie;
          }
        });

        if (cfg.redConfig) {
          player.getNetworkingEngine().registerResponseFilter(async (_, response) => {
            if (response.status === 403) {
              try {
                const freshCookie = await fetchCookieFromApi();
                if (freshCookie) {
                  cookieValue = freshCookie;
                  player.retryStreaming();
                }
              } catch (_) {}
            }
          });
        }

        try {
          showStatus('Loading…', 'warn', 0);
          await player.load(cfg.streamUrl);
          showStatus('Live', 'live', 4000);
          video.play().catch(() => {
            if (cfg.redConfig) showStatus('Tap to play', 'warn', 0);
          });
        } catch (_) {
          showStatus('Error loading stream', 'err', 0);
        }

        const unmuteOnGesture = () => {
          video.muted = false;
          if (cfg.redConfig) {
            setStatus((prev) => {
              if (prev.text === 'Tap to play') {
                video.play().catch(() => {});
                return { visible: true, type: 'live', text: 'Live' };
              }
              return prev;
            });
          }
        };
        container.addEventListener('pointerdown', unmuteOnGesture, { capture: true, once: true });
        container.addEventListener('click', unmuteOnGesture, { capture: true, once: true });
        window.addEventListener('click', unmuteOnGesture, { once: true });
        window.addEventListener('touchend', unmuteOnGesture, { once: true, passive: true });

        if (cfg.redConfig) {
          video.addEventListener('pause', () => showStatus('Paused', 'warn', 0));
          video.addEventListener('playing', () => {
            showStatus('Live', 'live', 3000);
            if (player && player.isLive()) {
              try {
                const range = player.seekRange();
                if (range && range.start && video.currentTime < range.start) player.goToLive();
              } catch (_) {}
            }
          });
          video.addEventListener('waiting', () => {
            if (!video.paused) showStatus('Buffering…', 'warn', 0);
          });
        } else {
          video.addEventListener('play', () => {
            video.muted = false;
          });
        }

        player.addEventListener('error', (ev) => {
          const err = ev.detail;
          if (cfg.redConfig && err) {
            if (err.severity === shaka.util.Error.Severity.RECOVERABLE || err.code === 3016 || err.code === 3015) {
              try {
                player.retryStreaming();
                return;
              } catch (_) {}
            }
          }
          showStatus(`Stream error: ${err && err.code ? err.code : ''}`, 'err', 5000);
        });
      } catch (err) {
        console.error(err);
        showStatus('Error initializing player', 'err', 0);
      }
    }

    start();

    return () => {
      cancelled = true;
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (ui) ui.destroy().catch(() => {});
      if (player) player.destroy().catch(() => {});
    };
  }, [cfg]);

  const wrapperClass = cfg.variant === 'red' ? 'page-shaka-red' : 'page-shaka-cyan';

  return (
    <div className={wrapperClass}>
      <div id="player-container" ref={containerRef}>
        <OneFlixBadge />
        <PlayerLiveBadge />
        <video id="video" ref={videoRef} autoPlay muted playsInline preload={cfg.redConfig ? 'auto' : 'metadata'} />
      </div>
      <div id="status" className={`${status.visible ? 'show ' : ''}${status.type}`}>
        <span className="st-dot" />
        <span id="statusText">{status.text}</span>
      </div>
    </div>
  );
}
