/**
 * Dynamic loader & shared UI utilities for Shaka Player (4.16.2 or 5.2.0) and mux.js.
 */

let currentShakaVersion = null;
const scriptPromises = {};

function loadCss(href, attrName) {
  document.querySelectorAll(`link[data-shaka-css]`).forEach((el) => {
    if (el.getAttribute('href') !== href) el.remove();
  });
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute(attrName || 'data-shaka-css', '1');
  document.head.appendChild(link);
}

function loadScript(src) {
  if (scriptPromises[src]) return scriptPromises[src];
  scriptPromises[src] = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load ' + src)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => {
      s.dataset.loaded = '1';
      resolve();
    };
    s.onerror = () => reject(new Error('Failed to load ' + src));
    document.head.appendChild(s);
  });
  return scriptPromises[src];
}

export async function loadShaka({ version = '4.16.2', withMux = false } = {}) {
  if (withMux && !window.muxjs) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mux.js/6.0.1/mux.min.js');
  }

  const isV5 = version === '5.2.0';
  const cssUrl = isV5
    ? 'https://cdnjs.cloudflare.com/ajax/libs/shaka-player/5.2.0/controls.min.css'
    : 'https://cdn.jsdelivr.net/npm/shaka-player@4.16.2/dist/controls.css';
  const jsUrl = isV5
    ? 'https://cdnjs.cloudflare.com/ajax/libs/shaka-player/5.2.0/shaka-player.ui.min.js'
    : 'https://cdn.jsdelivr.net/npm/shaka-player@4.16.2/dist/shaka-player.ui.min.js';

  loadCss(cssUrl, 'data-shaka-css');

  if (window.shaka && currentShakaVersion === version) {
    return window.shaka;
  }

  // If switching between v4 and v5 in SPA navigation, ensure the target script loads cleanly
  if (currentShakaVersion && currentShakaVersion !== version) {
    delete scriptPromises[jsUrl];
    const oldScript = document.querySelector(`script[data-shaka-js]`);
    if (oldScript) oldScript.remove();
  }

  await loadScript(jsUrl);
  const sTag = document.querySelector(`script[src="${jsUrl}"]`);
  if (sTag) sTag.setAttribute('data-shaka-js', version);
  currentShakaVersion = version;
  return window.shaka;
}

export function getDeviceTierProfile() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const mob = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const net = conn ? conn.effectiveType || '4g' : '4g';
  let tier = 'high';
  if (mob) {
    if (mem <= 1.5 || cores <= 2 || net === 'slow-2g' || net === '2g') tier = 'low';
    else if (mem <= 3 || cores <= 4) tier = 'mid';
  }
  const map = {
    low: { buf: 4, reBuf: 1.5, behind: 10, maxH: 480, maxBw: 1000000, bwEst: 400000 },
    mid: { buf: 7, reBuf: 1.5, behind: 20, maxH: 720, maxBw: 3000000, bwEst: 1000000 },
    high: { buf: 10, reBuf: 1.5, behind: 25, maxH: 1080, maxBw: 0, bwEst: 2000000 },
  };
  return map[tier];
}

export function ratioLabel(w, h) {
  if (!w || !h) return '—';
  function gcd(a, b) {
    return b ? gcd(b, a % b) : a;
  }
  const g = gcd(w, h) || 1;
  const rw = w / g;
  const rh = h / g;
  const named = {
    '16:9': 16 / 9,
    '4:3': 4 / 3,
    '21:9': 21 / 9,
    '1:1': 1,
    '9:16': 9 / 16,
    '3:2': 3 / 2,
    '5:4': 5 / 4,
    '2:1': 2,
  };
  const real = w / h;
  let best = null;
  let bestD = 0.02;
  Object.keys(named).forEach((k) => {
    const d = Math.abs(named[k] - real);
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  });
  if (best) return best;
  if (rw <= 40 && rh <= 40) return `${rw}:${rh}`;
  return `${real.toFixed(2)}:1`;
}

export function injectFitButton(containerEl, videoEl, { useSpBtnClass = true, showRatio = true } = {}) {
  const panel = containerEl?.querySelector('.shaka-controls-button-panel');
  if (!panel || panel.querySelector('.sp-fit-btn')) return !!panel?.querySelector('.sp-fit-btn');

  const anchor = panel.querySelector('.shaka-fullscreen-button');
  const FITS = ['contain', 'fill', 'cover'];
  const FIT_LABELS = { contain: 'Fit', fill: 'Fill', cover: 'Zoom' };
  let fitIdx = 0;

  const fitBtn = document.createElement('button');
  fitBtn.type = 'button';
  fitBtn.className = useSpBtnClass ? 'sp-btn sp-fit-btn' : 'sp-fit-btn';
  fitBtn.title = 'Video Fit: ' + FIT_LABELS.contain;
  fitBtn.setAttribute('aria-label', 'Cycle Video Fit Mode');
  fitBtn.innerHTML = `<span class="fit-pill">${showRatio ? '—' : 'Fit'}</span>`;

  if (anchor) panel.insertBefore(fitBtn, anchor);
  else panel.appendChild(fitBtn);

  let currentRatio = showRatio ? '—' : 'Fit';

  function applyFit(i) {
    fitIdx = i;
    const m = FITS[i];
    videoEl.classList.remove('mode-fill', 'mode-cover');
    if (m === 'fill') videoEl.classList.add('mode-fill');
    if (m === 'cover') videoEl.classList.add('mode-cover');
    fitBtn.classList.remove('mode-fill', 'mode-cover');
    if (m !== 'contain') fitBtn.classList.add('mode-' + m);
    fitBtn.title = 'Video Fit: ' + FIT_LABELS[m];
    const pill = fitBtn.querySelector('.fit-pill');
    if (pill) pill.textContent = m === 'contain' ? currentRatio : FIT_LABELS[m];
  }

  fitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    applyFit((fitIdx + 1) % FITS.length);
  });

  const onFsChange = () => {
    if (!(document.fullscreenElement || document.webkitFullscreenElement)) applyFit(0);
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  videoEl.addEventListener('webkitendfullscreen', () => applyFit(0));

  if (anchor) {
    anchor.addEventListener(
      'click',
      () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          if (videoEl.webkitEnterFullscreen && !document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
            videoEl.webkitEnterFullscreen();
          }
        }
      },
      { capture: true }
    );
  }

  if (showRatio) {
    let ratioTries = 0;
    const updateRatio = () => {
      const pill = fitBtn.querySelector('.fit-pill');
      if (!pill) return;
      if (videoEl.videoWidth > 0) {
        currentRatio = ratioLabel(videoEl.videoWidth, videoEl.videoHeight);
        if (FITS[fitIdx] === 'contain') pill.textContent = currentRatio;
        ratioTries = 0;
      } else if (ratioTries < 15) {
        ratioTries++;
        setTimeout(updateRatio, 700);
      }
    };
    videoEl.addEventListener('loadedmetadata', () => {
      ratioTries = 0;
      updateRatio();
    });
    videoEl.addEventListener('resize', updateRatio);
    const onFirstFrame = () => {
      videoEl.removeEventListener('timeupdate', onFirstFrame);
      updateRatio();
    };
    videoEl.addEventListener('timeupdate', onFirstFrame);
    updateRatio();
  }

  return true;
}

export function shakaErrStr(e) {
  if (!e) return 'Playback Error';
  const cat = { 1: 'Network', 2: 'Text', 3: 'Media', 4: 'Manifest', 5: 'Stream', 6: 'DRM', 7: 'Player' };
  let s = (cat[e.category] || 'Error') + ' ' + e.category + ':' + e.code;
  if (e.data && e.data[0] && typeof e.data[0] === 'string') s += ' — ' + e.data[0].slice(0, 72);
  return s;
}
