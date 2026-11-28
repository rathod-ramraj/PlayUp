/**
 * PlayUp Core Streaming & Performance Engine
 * Consolidates NetworkProfile, LiveStreamConfig, VolumeBoost, PerfController,
 * PlayerPrefetch, IframePlayer (connection warm-up + pooling), and LivePlayerCore (HLS + Safari + Iframe).
 */

/* ─── NETWORK PROFILE ─── */
export const NetworkProfile = {
  get() {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    const et = (c && c.effectiveType) || 'unknown';
    const dl = c && typeof c.downlink === 'number' ? c.downlink : 10;
    const rtt = c && typeof c.rtt === 'number' ? c.rtt : 80;
    const saveData = !!(c && c.saveData);

    let tier = 'mid';
    if (saveData || et === 'slow-2g' || et === '2g' || dl < 1.2 || rtt > 450) {
      tier = 'slow';
    } else if (et === '4g' && dl >= 8 && rtt < 120) {
      tier = 'fast';
    } else if (et === '3g' || dl < 4) {
      tier = 'mid';
    }

    const maxBufferLength = tier === 'slow' ? 8 : tier === 'fast' ? 7 : 8;
    const startLevel = tier === 'slow' || saveData ? 0 : tier === 'fast' ? 1 : 0;
    const maxBitrate = tier === 'slow' ? 900000 : tier === 'mid' ? 2800000 : 0;
    const abrEwmaDefaultEstimate = tier === 'slow' ? 280000 : tier === 'mid' ? 450000 : 1200000;

    return {
      tier,
      effectiveType: et,
      downlink: dl,
      rtt,
      saveData,
      maxBufferLength,
      startLevel,
      maxBitrate,
      abrEwmaDefaultEstimate,
    };
  },
};

/* ─── HLS CONFIG ─── */
const HLS_BASE = {
  debug: false,
  lowLatencyMode: true,
  liveDurationInfinity: true,
  liveSyncDurationCount: 2,
  liveMaxLatencyDurationCount: 8,
  maxBufferLength: 8,
  maxMaxBufferLength: 18,
  backBufferLength: 12,
  highBufferWatchdogPeriod: 1,
  nudgeMaxRetry: 12,
  maxFragLookUpTolerance: 0.35,
  maxStarvationDelay: 3.5,
  maxLoadingDelay: 3.5,
  fragLoadingMaxRetry: 8,
  fragLoadingRetryDelay: 800,
  manifestLoadingMaxRetry: 8,
  manifestLoadingRetryDelay: 800,
  abrEwmaSlowLive: 6,
  abrEwmaFastLive: 3,
  abrBandWidthFactor: 0.85,
  abrBandWidthUpFactor: 0.65,
  abrMaxWithRealBitrate: true,
  autoStartLoad: false,
};

export const LiveStreamConfig = {
  BASE: HLS_BASE,
  buildHlsConfig(net, opts = {}) {
    const low = opts.lowLatency !== false;
    const maxBuf = net && typeof net.maxBufferLength === 'number' ? net.maxBufferLength : 8;
    const maxMax = Math.min(20, maxBuf + 6);
    const startLevel =
      typeof opts.startLevel === 'number'
        ? opts.startLevel
        : net && typeof net.startLevel === 'number'
          ? net.startLevel
          : 0;

    return {
      ...HLS_BASE,
      lowLatencyMode: low,
      maxBufferLength: maxBuf,
      maxMaxBufferLength: maxMax,
      backBufferLength: Math.min(10, maxBuf + 2),
      startLevel,
      abrEwmaDefaultEstimate:
        net && typeof net.abrEwmaDefaultEstimate === 'number'
          ? net.abrEwmaDefaultEstimate
          : low
            ? 450000
            : 280000,
      liveSyncDurationCount: net && net.tier === 'slow' ? 3 : 2,
      liveMaxLatencyDurationCount: net && net.tier === 'slow' ? 12 : 8,
    };
  },
};

/* ─── VOLUME BOOST ─── */
let audioCtx = null;
const DEFAULT_GAIN = 1.45;

function getAudioContext() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch (_) {}
  return audioCtx;
}

export const VolumeBoost = {
  GAIN: DEFAULT_GAIN,
  resume() {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  },
  attach(video, gain = DEFAULT_GAIN) {
    if (!video || video._volBoosted) return;
    video.muted = false;
    video.volume = 1;
    video.defaultMuted = false;

    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const source = ctx.createMediaElementSource(video);
      const gainNode = ctx.createGain();
      gainNode.gain.value = typeof gain === 'number' ? gain : DEFAULT_GAIN;
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      video._volBoosted = true;
      video._gainNode = gainNode;
      VolumeBoost.resume();
    } catch (_) {
      video.volume = 1;
      video.muted = false;
    }
  },
};

if (typeof window !== 'undefined' && !window._volBoostResumeBound) {
  window._volBoostResumeBound = true;
  window.addEventListener('click', VolumeBoost.resume, { passive: true });
  window.addEventListener('keydown', VolumeBoost.resume, { passive: true });
}

/* ─── PERF CONTROLLER ─── */
let streaming = false;
let iframeActive = false;
let playerVisible = true;
let sectionObserver = null;
let playerObserver = null;
let videoWatchTimer = null;

function applyRootPerfClasses() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const mqMobile = window.matchMedia('(max-width: 768px)');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = mqMobile.matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const saveData = navigator.connection && navigator.connection.saveData;
  const lowPower = mqReduce.matches || mobile || cores <= 4 || mem <= 4 || !!saveData;

  root.classList.toggle('perf-mobile', mobile);
  root.classList.toggle('perf-low-power', lowPower);
  root.classList.toggle('perf-streaming', streaming);
  root.classList.toggle('perf-iframe-active', iframeActive);
  root.classList.toggle('perf-player-visible', playerVisible);
  root.classList.toggle(
    'perf-pause-animations',
    streaming || iframeActive || mobile || mqReduce.matches || !playerVisible
  );
}

function watchVideoIn(container) {
  if (videoWatchTimer) {
    clearInterval(videoWatchTimer);
    videoWatchTimer = null;
  }
  if (!container) return;

  function bindVideo(video) {
    if (!video || video._perfBound) return;
    video._perfBound = true;
    video.addEventListener('playing', () => PerfController.setStreaming(true), { passive: true });
    video.addEventListener(
      'pause',
      () => {
        if (!video.ended) PerfController.setStreaming(false);
      },
      { passive: true }
    );
    video.addEventListener('ended', () => PerfController.setStreaming(false), { passive: true });
    if (!video.paused && !video.ended) PerfController.setStreaming(true);
  }

  bindVideo(container.querySelector('video'));
  videoWatchTimer = setInterval(() => {
    const v = container.querySelector('video');
    if (v) {
      bindVideo(v);
      clearInterval(videoWatchTimer);
      videoWatchTimer = null;
    }
  }, 400);
}

export const PerfController = {
  init(opts = {}) {
    applyRootPerfClasses();
    if (sectionObserver) sectionObserver.disconnect();
    if (playerObserver) playerObserver.disconnect();

    if ('IntersectionObserver' in window) {
      const nodes = document.querySelectorAll('.section, .alt-section, .glass-wrap, .feat-card, footer');
      if (nodes.length) {
        sectionObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              entry.target.classList.toggle('perf-offscreen', !entry.isIntersecting);
            }
          },
          { root: null, rootMargin: '80px 0px', threshold: 0.08 }
        );
        nodes.forEach((n) => sectionObserver.observe(n));
      }

      if (opts.playerEl) {
        playerObserver = new IntersectionObserver(
          (entries) => {
            playerVisible = !!(entries[0] && entries[0].isIntersecting);
            applyRootPerfClasses();
          },
          { threshold: 0.12 }
        );
        playerObserver.observe(opts.playerEl);
      }
    }

    const mqMobile = window.matchMedia('(max-width: 768px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    mqMobile.addEventListener?.('change', applyRootPerfClasses);
    mqReduce.addEventListener?.('change', applyRootPerfClasses);

    return () => {
      if (sectionObserver) sectionObserver.disconnect();
      if (playerObserver) playerObserver.disconnect();
      mqMobile.removeEventListener?.('change', applyRootPerfClasses);
      mqReduce.removeEventListener?.('change', applyRootPerfClasses);
    };
  },
  setStreaming(active) {
    streaming = !!active;
    applyRootPerfClasses();
  },
  setIframeActive(active) {
    iframeActive = !!active;
    if (iframeActive) streaming = true;
    applyRootPerfClasses();
  },
  onStreamStarted(container) {
    PerfController.setStreaming(true);
    watchVideoIn(container);
  },
  onStreamStopped() {
    PerfController.setStreaming(false);
    if (videoWatchTimer) {
      clearInterval(videoWatchTimer);
      videoWatchTimer = null;
    }
  },
  isActive() {
    return streaming || iframeActive;
  },
};

/* ─── IFRAME PLAYER POOL ─── */
const iframePool = Object.create(null);
let parkEl = null;

function ensurePark() {
  if (parkEl && document.body.contains(parkEl)) return parkEl;
  parkEl = document.createElement('div');
  parkEl.id = 'iframe-park';
  parkEl.setAttribute('aria-hidden', 'true');
  parkEl.style.cssText =
    'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none;contain:strict';
  document.body.appendChild(parkEl);
  return parkEl;
}

function stopIframeEl(iframe) {
  if (!iframe) return;
  try {
    iframe.src = 'about:blank';
  } catch (_) {}
  iframe.removeAttribute('src');
  iframe.style.display = 'none';
}

function removePoster(container) {
  if (!container) return;
  const poster = container.querySelector('.iframe-poster');
  if (poster && poster.parentNode) poster.parentNode.removeChild(poster);
}

function createIframeElement() {
  const iframe = document.createElement('iframe');
  iframe.className = 'live-iframe';
  iframe.setAttribute('width', '600');
  iframe.setAttribute('height', '400');
  iframe.title = 'Iframe Example';
  iframe.loading = 'eager';
  iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
  iframe.setAttribute('allowfullscreen', 'true');
  iframe.setAttribute('webkitallowfullscreen', 'true');
  iframe.setAttribute('mozallowfullscreen', 'true');
  iframe.setAttribute('playsinline', 'true');
  iframe.setAttribute('webkit-playsinline', 'true');
  iframe.setAttribute('allowtransparency', 'true');
  iframe.referrerPolicy = 'no-referrer';
  iframe.setAttribute('referrerpolicy', 'no-referrer');
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
  iframe.setAttribute('importance', 'high');
  return iframe;
}

export const IframePlayer = {
  preconnect(url) {
    if (!url || (!/^https?:/i.test(url) && !url.startsWith('/'))) return;
    let origin;
    try {
      origin = new URL(url, window.location.origin).origin;
    } catch (_) {
      return;
    }
    if (origin === window.location.origin) return;
    if (document.querySelector(`link[data-iframe-warm="${origin}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = origin;
    link.crossOrigin = 'anonymous';
    link.setAttribute('data-iframe-warm', origin);
    document.head.appendChild(link);
    const dns = document.createElement('link');
    dns.rel = 'dns-prefetch';
    dns.href = origin;
    dns.setAttribute('data-iframe-warm', `${origin}-dns`);
    document.head.appendChild(dns);
  },
  suspendAll() {
    for (const key in iframePool) {
      if (!Object.prototype.hasOwnProperty.call(iframePool, key)) continue;
      stopIframeEl(iframePool[key].iframe);
      iframePool[key].loaded = false;
      iframePool[key].mounted = false;
    }
  },
  park(iframe) {
    if (!iframe) return;
    const src = iframe.getAttribute('data-stream-src') || iframe.src || '';
    stopIframeEl(iframe);
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    ensurePark().appendChild(iframe);
    if (src && iframePool[src]) {
      iframePool[src].mounted = false;
      iframePool[src].loaded = false;
    }
  },
  mount(src, ctx) {
    if (!src || !ctx || !ctx.container) return null;
    IframePlayer.suspendAll();
    if (ctx.onBeforeLoad) ctx.onBeforeLoad();
    IframePlayer.preconnect(src);
    removePoster(ctx.container);

    let entry = iframePool[src];
    if (!entry) {
      entry = iframePool[src] = { iframe: createIframeElement(), loaded: false, mounted: false };
    }

    const iframe = entry.iframe;
    if (iframe.parentNode === ensurePark()) {
      ensurePark().removeChild(iframe);
    }

    iframe.style.display = 'block';
    ctx.container.insertBefore(iframe, ctx.bufOverlay || null);
    entry.mounted = true;

    PerfController.setIframeActive(true);

    if (entry.loaded && iframe.src === src) {
      ctx.hideBuffer?.();
      ctx.onFragBuffered?.();
      return iframe;
    }

    if (!ctx.skipBuffer) ctx.showBuffer?.();

    const onReady = () => {
      entry.loaded = true;
      ctx.hideBuffer?.();
      ctx.onFragBuffered?.();
      PerfController.onStreamStarted(ctx.container);
    };

    if (!entry.loaded || iframe.getAttribute('data-stream-src') !== src) {
      iframe.setAttribute('data-stream-src', src);
      iframe.addEventListener('load', onReady, { once: true });
      iframe.addEventListener(
        'error',
        () => {
          entry.loaded = false;
          ctx.onFatal?.(ctx.channel);
        },
        { once: true }
      );
      iframe.src = src;
    } else {
      onReady();
    }

    return iframe;
  },
  detachFrom(container) {
    if (!container) return;
    removePoster(container);
    const iframe = container.querySelector('iframe.live-iframe');
    if (iframe) IframePlayer.park(iframe);
    else IframePlayer.suspendAll();
    const hasOther = container.querySelector('video');
    if (!hasOther) PerfController.setIframeActive(false);
  },
};

/* ─── HLS PREFETCH ─── */
const warmHlsInstances = {};

export const PlayerPrefetch = {
  scheduleWarm(url) {
    if (!url || PerfController.isActive()) return;
    if (/\.m3u8(\?|$)/i.test(url)) {
      fetch(url, { mode: 'cors', credentials: 'omit', cache: 'default' }).catch(() => {});
    } else if (/^https?:/i.test(url)) {
      const run = () => {
        if (PerfController.isActive()) return;
        fetch(url, { mode: 'no-cors', credentials: 'omit' }).catch(() => {});
      };
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 3000 });
      else setTimeout(run, 200);
    }
  },
  stopAllWarmHls() {
    for (const url in warmHlsInstances) {
      if (!Object.prototype.hasOwnProperty.call(warmHlsInstances, url)) continue;
      const entry = warmHlsInstances[url];
      if (entry.video) {
        try {
          entry.video.pause();
          entry.video.muted = true;
          entry.video.removeAttribute('src');
          entry.video.load();
        } catch (_) {}
        if (entry.video.parentNode) entry.video.parentNode.removeChild(entry.video);
      }
      if (entry.hls) {
        try {
          entry.hls.destroy();
        } catch (_) {}
      }
      delete warmHlsInstances[url];
    }
  },
};

/* ─── HLS.JS DYNAMIC LOADER ─── */
let hlsPromise = null;
export function ensureHlsJs() {
  if (window.Hls) return Promise.resolve(window.Hls);
  if (hlsPromise) return hlsPromise;
  hlsPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-hls-lib]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Hls), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.15/dist/hls.min.js';
    s.async = true;
    s.setAttribute('data-hls-lib', '1');
    s.onload = () => resolve(window.Hls);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return hlsPromise;
}

/* ─── LIVE PLAYER CORE ─── */
let hlsInstance = null;
let videoEl = null;
let bufferDebounce = null;
const metrics = {
  streamStart: 0,
  manifestMs: null,
  firstFrameMs: null,
  levelSwitches: 0,
  bufferEvents: 0,
};

function stopVideoElement(v) {
  if (!v) return;
  try {
    v.pause();
    v.muted = true;
    v.removeAttribute('src');
    v.load();
  } catch (_) {}
}

function removeVideos(elRatio) {
  if (!elRatio) return;
  const videos = elRatio.querySelectorAll('video');
  videos.forEach((v) => {
    stopVideoElement(v);
    if (v.parentNode) v.parentNode.removeChild(v);
  });
}

function debouncedBuffer(showFn, hideFn, show) {
  if (bufferDebounce) {
    clearTimeout(bufferDebounce);
    bufferDebounce = null;
  }
  if (show) {
    bufferDebounce = setTimeout(() => {
      bufferDebounce = null;
      metrics.bufferEvents++;
      showFn?.();
    }, 220);
  } else {
    hideFn?.();
  }
}

function wireHlsPlayback(hls, video, src, ch, ctx) {
  const HlsLib = window.Hls;
  hlsInstance = hls;
  videoEl = video;
  PerfController.setIframeActive(false);

  video.className = 'live-video';
  video.removeAttribute('style');
  video.muted = false;
  video.defaultMuted = false;
  video.volume = 1;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.playsInline = true;
  video.autoplay = true;
  video.preload = 'auto';
  video.controls = ctx.showControls !== false;
  if (video.controls) {
    video.setAttribute('controls', '');
    video.setAttribute('controlsList', 'nodownload noremoteplayback');
  }
  VolumeBoost.attach(video);

  metrics.streamStart = performance.now();
  metrics.manifestMs = null;
  metrics.firstFrameMs = null;

  let netFailStreak = 0;

  hls.on(HlsLib.Events.MANIFEST_PARSED, () => {
    metrics.manifestMs = Math.round(performance.now() - metrics.streamStart);
    hls.startLoad();
    const netCap = NetworkProfile.get();
    if (netCap && netCap.maxBitrate > 0 && hls.levels && hls.levels.length) {
      let capIdx = 0;
      for (let li = 0; li < hls.levels.length; li++) {
        if (hls.levels[li].bitrate <= netCap.maxBitrate) capIdx = li;
      }
      hls.autoLevelCapping = capIdx;
    }
  });

  hls.on(HlsLib.Events.FRAG_BUFFERED, () => {
    if (metrics.firstFrameMs == null && video.readyState >= 2) {
      metrics.firstFrameMs = Math.round(performance.now() - metrics.streamStart);
    }
    netFailStreak = 0;
    ctx.onFragBuffered?.();
  });

  hls.on(HlsLib.Events.LEVEL_SWITCHED, () => {
    metrics.levelSwitches++;
    ctx.onLevelSwitch?.(hls);
  });

  hls.on(HlsLib.Events.ERROR, (_, data) => {
    if (!data.fatal) return;
    if (data.type === HlsLib.ErrorTypes.NETWORK_ERROR) {
      netFailStreak++;
      if (netFailStreak >= 3 && hls.levels && hls.levels.length) {
        const cap = hls.autoLevelCapping >= 0 ? hls.autoLevelCapping : hls.levels.length - 1;
        hls.autoLevelCapping = Math.max(0, cap - 1);
        netFailStreak = 0;
      }
      ctx.showBuffer?.();
      try {
        hls.startLoad();
      } catch (_) {}
    } else if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR) {
      try {
        hls.recoverMediaError();
      } catch (_) {
        ctx.onFatal?.(ch);
      }
    } else {
      ctx.onFatal?.(ch);
    }
  });

  video.addEventListener('waiting', () => debouncedBuffer(ctx.showBuffer, ctx.hideBuffer, true), { passive: true });
  video.addEventListener('playing', () => debouncedBuffer(ctx.showBuffer, ctx.hideBuffer, false), { passive: true });
  video.addEventListener('canplay', () => debouncedBuffer(ctx.showBuffer, ctx.hideBuffer, false), { passive: true });

  if (!video.parentNode) {
    ctx.container.insertBefore(video, ctx.bufOverlay || null);
  }

  hls.loadSource(src);
  hls.attachMedia(video);
  video.play().catch(() => {});
  return true;
}

function attachNativeMse(src, ch, ctx) {
  IframePlayer.detachFrom(ctx.container);
  const video = document.createElement('video');
  video.className = 'live-video';
  video.muted = false;
  video.defaultMuted = false;
  video.volume = 1;
  video.playsInline = true;
  video.autoplay = true;
  video.preload = 'auto';
  video.controls = ctx.showControls !== false;
  if (video.controls) {
    video.setAttribute('controls', '');
    video.setAttribute('controlsList', 'nodownload noremoteplayback');
  }
  VolumeBoost.attach(video);
  videoEl = video;
  video.src = src;

  video.addEventListener('waiting', () => ctx.showBuffer?.(), { passive: true });
  video.addEventListener('playing', () => ctx.hideBuffer?.(), { passive: true });
  video.addEventListener('canplay', () => ctx.hideBuffer?.(), { passive: true });
  video.addEventListener(
    'loadeddata',
    () => {
      ctx.hideBuffer?.();
      ctx.onFragBuffered?.();
    },
    { passive: true }
  );
  video.addEventListener('error', () => ctx.onFatal?.(ch), { once: true });

  ctx.container.insertBefore(video, ctx.bufOverlay || null);
  video.play().catch(() => {});
  return true;
}

function isDirectM3u8Src(src) {
  if (!src) return false;
  try {
    return /\.m3u8$/i.test(new URL(src, window.location.origin).pathname);
  } catch (_) {
    return /^[^?#]+\.m3u8(\?|#|$)/i.test(src);
  }
}

export const LivePlayerCore = {
  destroy(elRatio) {
    if (bufferDebounce) {
      clearTimeout(bufferDebounce);
      bufferDebounce = null;
    }
    if (hlsInstance) {
      try {
        hlsInstance.destroy();
      } catch (_) {}
      hlsInstance = null;
    }
    if (videoEl) {
      stopVideoElement(videoEl);
      videoEl = null;
    }
    PlayerPrefetch.stopAllWarmHls();
    IframePlayer.suspendAll();
    if (elRatio) {
      IframePlayer.detachFrom(elRatio);
      removeVideos(elRatio);
    }
  },
  async load(ch, ctx) {
    LivePlayerCore.destroy(ctx.container);
    const src = ch.iframeSrc || '';
    const iframeOnly = ch.type === 'iframe';
    const isM3u8 = !iframeOnly && (ch.type === 'hls' || isDirectM3u8Src(src));

    if (ctx.showControls == null) ctx.showControls = isM3u8;
    ctx.skipBuffer = iframeOnly;

    if (!iframeOnly) ctx.showBuffer?.();

    if (iframeOnly || !isM3u8) {
      IframePlayer.preconnect(src);
    } else if (!PerfController.isActive()) {
      PlayerPrefetch.scheduleWarm(src);
    }

    if (isM3u8) {
      const HlsLib = await ensureHlsJs();
      if (HlsLib && HlsLib.isSupported()) {
        ctx.showBuffer?.();
        const net = NetworkProfile.get();
        const cfg = LiveStreamConfig.buildHlsConfig(net, { lowLatency: ctx.lowLatency !== false });
        const hls = new HlsLib(cfg);
        const video = document.createElement('video');
        return wireHlsPlayback(hls, video, src, ch, ctx) ? 'hls' : null;
      }
      if (document.createElement('video').canPlayType('application/vnd.apple.mpegurl')) {
        ctx.showBuffer?.();
        return attachNativeMse(src, ch, ctx) ? 'native' : null;
      }
    }

    ctx.channel = ch;
    IframePlayer.mount(src, ctx);
    return 'iframe';
  },
  getMetrics: () => metrics,
  getVideo: () => videoEl,
  getHlsInstance: () => hlsInstance,
};
