import { useEffect } from 'react';

/**
 * Player keyboard shortcuts (F fullscreen, R reload, Space/K play-pause, M mute,
 * Arrows volume/seek, L low-latency toggle, Esc exit fullscreen).
 */
export function usePlayerKeyboard({ containerRef, onReload, showToast, onToggleFullscreen, onToggleLowLatency }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        !e.target ||
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.tagName === 'SELECT' ||
        e.target.isContentEditable
      ) {
        return;
      }
      const key = e.key || '';
      const elRatio = containerRef.current;
      if (!elRatio) return;

      if (key === 'f' || key === 'F') {
        e.preventDefault();
        onToggleFullscreen?.();
        return;
      }

      if (key === 'Escape' && (document.fullscreenElement || document.webkitFullscreenElement)) {
        e.preventDefault();
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
        return;
      }

      if (key === 'r' || key === 'R') {
        e.preventDefault();
        onReload?.();
        showToast?.('Reloading stream');
        return;
      }

      if (key === ' ' || key === 'k' || key === 'K') {
        e.preventDefault();
        const video = elRatio.querySelector('video');
        if (video) {
          if (video.paused) {
            video.play().catch(() => {});
            showToast?.('Play');
          } else {
            video.pause();
            showToast?.('Pause');
          }
        } else {
          const ifr = elRatio.querySelector('iframe');
          if (ifr && ifr.contentWindow) {
            try {
              ifr.contentWindow.postMessage({ action: 'toggle' }, '*');
            } catch (_) {}
          }
          showToast?.('Play / Pause');
        }
        return;
      }

      if (key === 'm' || key === 'M') {
        e.preventDefault();
        const vid = elRatio.querySelector('video');
        if (vid) {
          vid.muted = !vid.muted;
          showToast?.(vid.muted ? 'Muted' : 'Unmuted');
        }
        return;
      }

      if (key === 'ArrowUp') {
        e.preventDefault();
        const vid = elRatio.querySelector('video');
        if (vid) {
          if (vid._gainNode) {
            vid._gainNode.gain.value = Math.min(2, +(vid._gainNode.gain.value + 0.1).toFixed(2));
            showToast?.('Volume ' + Math.round(vid._gainNode.gain.value * 100) + '%');
          } else {
            vid.volume = Math.min(1, +(vid.volume + 0.1).toFixed(1));
            showToast?.('Volume ' + Math.round(vid.volume * 100) + '%');
          }
        }
        return;
      }

      if (key === 'ArrowDown') {
        e.preventDefault();
        const vid = elRatio.querySelector('video');
        if (vid) {
          if (vid._gainNode) {
            vid._gainNode.gain.value = Math.max(0.2, +(vid._gainNode.gain.value - 0.1).toFixed(2));
            showToast?.('Volume ' + Math.round(vid._gainNode.gain.value * 100) + '%');
          } else {
            vid.volume = Math.max(0, +(vid.volume - 0.1).toFixed(1));
            showToast?.('Volume ' + Math.round(vid.volume * 100) + '%');
          }
        }
        return;
      }

      if (key === 'ArrowRight') {
        e.preventDefault();
        const vid = elRatio.querySelector('video');
        if (vid && Number.isFinite(vid.duration)) {
          vid.currentTime = Math.min(vid.duration, vid.currentTime + 10);
          showToast?.('+10s');
        } else {
          showToast?.('Live - no forward seek');
        }
        return;
      }

      if (key === 'ArrowLeft') {
        e.preventDefault();
        const vid = elRatio.querySelector('video');
        if (vid && Number.isFinite(vid.duration)) {
          vid.currentTime = Math.max(0, vid.currentTime - 10);
          showToast?.('-10s');
        } else {
          showToast?.('Live - DVR when available');
        }
        return;
      }

      if (key === 'l' || key === 'L') {
        e.preventDefault();
        onToggleLowLatency?.();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [containerRef, onReload, showToast, onToggleFullscreen, onToggleLowLatency]);
}
