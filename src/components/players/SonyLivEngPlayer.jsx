import { useEffect, useRef, useState } from 'react';
import { injectFitButton, loadShaka } from '../../services/shakaLoader';

const CONFIG = {
  apiUrl: 'https://allrounder3-0.pages.dev/api/sports.json',
  channelId: 'STEN1',
  fallback: {
    streamUrl: 'https://jiotvpllive.cdn.jio.com/bpk-tv/SonySportsTen1HDSTB_BTS/WDVLive/index.mpd',
    drmKeys: [
      '3cd96ce073bb51428a454251943143b8:9cf359bd8e323b05248caacc2b4da6c9',
      '4ad1bbe0ba195aceb58a6e5f1ee3cc6f:4804a8a9a97bb14b0488e08942ab85e3',
      'b5185c603f4c5cb794d9dae1b55bce38:c019b2cd8c7944cc90b66cfce3b7132c',
      '36ce7134ee6753beb5c0126e5c8cce02:c28f9b7c3c5d8b8416820173637770a4',
      '8307b4c86cbc54e3a4a635b662e5a44a:41a0b587ea7e3bff24156ef9b27c87dc',
    ],
    cookie: '',
  },
};

function buildClearKeys(keyArray) {
  const clearKeys = {};
  if (!Array.isArray(keyArray)) return clearKeys;
  keyArray.forEach((pair) => {
    if (!pair || typeof pair !== 'string') return;
    const idx = pair.indexOf(':');
    if (idx === -1) return;
    const kid = pair.slice(0, idx).trim();
    const key = pair.slice(idx + 1).trim();
    if (kid && key) clearKeys[kid] = key;
  });
  return clearKeys;
}

export default function SonyLivEngPlayer() {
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

    async function fetchChannel(id) {
      const res = await fetch(CONFIG.apiUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const channels = Array.isArray(data) ? data : data.channels || data.data || data.items || [];
      const ch = channels.find((c) => c && (c.id === id || c.name === id));
      if (!ch) throw new Error('Channel ' + id + ' not found');
      return ch;
    }

    async function init() {
      try {
        const shaka = await loadShaka({ version: '4.16.2' });
        if (cancelled) return;
        shaka.polyfill.installAll();
        if (!shaka.Player.isBrowserSupported()) {
          showStatus('Browser Not Supported', 'err', 0);
          return;
        }

        const container = containerRef.current;
        const video = videoRef.current;
        if (!container || !video) return;

        player = new shaka.Player();
        await player.attach(video);
        ui = new shaka.ui.Overlay(player, container, video);

        ui.configure({
          addBigPlayButton: true,
          controlPanelElements: ['play_pause', 'mute', 'time_and_duration', 'spacer', 'quality', 'picture_in_picture', 'fullscreen'],
          seekBarColors: { base: '#828282', buffered: '#ffc336', played: '#1fc7ff' },
        });

        let injectCount = 0;
        const tryInject = () => {
          if (cancelled) return;
          if (injectFitButton(container, video, { useSpBtnClass: false, showRatio: true })) return;
          if (++injectCount < 5) setTimeout(tryInject, 150);
        };
        tryInject();

        showStatus('Fetching channel…', 'warn', 0);
        let channel;
        try {
          channel = await fetchChannel(CONFIG.channelId);
        } catch (_) {
          showStatus('API failed — using fallback', 'warn', 3000);
          channel = {
            stream_url: CONFIG.fallback.streamUrl,
            key: CONFIG.fallback.drmKeys,
            cookie: CONFIG.fallback.cookie,
          };
        }
        if (cancelled) return;

        const streamUrl = channel.stream_url || CONFIG.fallback.streamUrl;
        const drmKeys = channel.key || channel.drmKeys || CONFIG.fallback.drmKeys;
        const clearKeys = buildClearKeys(drmKeys);

        player.configure({
          drm: { clearKeys },
          manifest: { defaultPresentationDelay: 5 },
          streaming: { lowLatencyMode: true, bufferingGoal: 10, rebufferingGoal: 2, safeSeekOffset: 5 },
        });

        const cookieValue = channel.cookie || '';
        const urlCookie = cookieValue.startsWith('__hdnea__=') ? cookieValue.slice(10) : cookieValue;

        if (cookieValue) {
          player.getNetworkingEngine().registerRequestFilter((type, request) => {
            request.headers['Referer'] = 'https://www.jiotv.com/';
            request.headers['User-Agent'] = 'plaYtv/7.1.5 (Linux;Android 13) ExoPlayerLib/2.11.6';
            request.headers['Cookie'] = cookieValue.startsWith('__hdnea__=') ? cookieValue : '__hdnea__=' + cookieValue;
            if (
              (type === shaka.net.NetworkingEngine.RequestType.MANIFEST ||
                type === shaka.net.NetworkingEngine.RequestType.SEGMENT) &&
              urlCookie &&
              !request.uris[0].includes('__hdnea__')
            ) {
              const sep = request.uris[0].includes('?') ? '&' : '?';
              request.uris[0] += sep + '__hdnea__=' + urlCookie;
            }
          });
        }

        try {
          showStatus('Loading…', 'warn', 0);
          await player.load(streamUrl);
          showStatus('Live', 'live', 4000);
          video.play().catch(() => {});
        } catch (e) {
          console.error(e);
          showStatus('Error loading stream', 'err', 0);
        }

        video.addEventListener('play', () => {
          video.muted = false;
        });
        const unmuteOnce = () => {
          video.muted = false;
        };
        container.addEventListener('pointerdown', unmuteOnce, { capture: true, once: true });
        container.addEventListener('click', unmuteOnce, { capture: true, once: true });
        player.addEventListener('error', (ev) => {
          const err = ev.detail;
          showStatus('Stream error: ' + (err?.code || ''), 'err', 5000);
        });
      } catch (e) {
        console.error(e);
        showStatus('Error initializing player', 'err', 0);
      }
    }

    init();

    return () => {
      cancelled = true;
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (ui) ui.destroy().catch(() => {});
      if (player) player.destroy().catch(() => {});
    };
  }, []);

  return (
    <div className="page-shaka-cyan">
      <div id="player-container" ref={containerRef}>
        <video id="video" ref={videoRef} autoPlay muted playsInline preload="metadata" />
      </div>
      <div id="status" className={`${status.visible ? 'show ' : ''}${status.type}`}>
        <span className="st-dot" />
        <span id="statusText">{status.text}</span>
      </div>
    </div>
  );
}
