import { useEffect, useState } from 'react';

function isMobileOrTablet() {
  const ua = (navigator.userAgent || navigator.vendor || window.opera || '').toLowerCase();
  const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|tablet|silk|kindle|playbook|nexus/i.test(ua);
  const isIPadOS =
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    (navigator.maxTouchPoints > 0 && /macintosh/i.test(ua));
  const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = Math.min(window.screen.width || 9999, window.screen.height || 9999) <= 1024;
  return isMobileUA || isIPadOS || (hasTouch && isCoarsePointer) || (hasTouch && isSmallScreen);
}

export function useDevtoolsGuard(enabled = true) {
  const [dtOpen, setDtOpen] = useState(false);

  useEffect(() => {
    if (!enabled || isMobileOrTablet()) return undefined;

    const showBlock = () => {
      try {
        alert('This function is not allowed here.');
      } catch (_) {}
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      showBlock();
    };

    const onKeyDown = (e) => {
      const key = e.key || '';
      if (key === 'F12') {
        e.preventDefault();
        showBlock();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C', 'K', 'E'].includes(key.toUpperCase())) {
        e.preventDefault();
        showBlock();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'u') {
        e.preventDefault();
        showBlock();
        return;
      }
      if (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key.toLowerCase())) {
        e.preventDefault();
        showBlock();
      }
    };

    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('keydown', onKeyDown, true);

    let lastOpen = false;
    const iv = setInterval(() => {
      const wDiff = Math.abs(window.outerWidth - window.innerWidth);
      const hDiff = Math.abs(window.outerHeight - window.innerHeight);
      const isOpen = wDiff > 160 || hDiff > 160;
      if (isOpen !== lastOpen) {
        lastOpen = isOpen;
        setDtOpen(isOpen);
        if (isOpen) showBlock();
      }
    }, 3000);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.removeEventListener('keydown', onKeyDown, true);
      clearInterval(iv);
    };
  }, [enabled]);

  return dtOpen;
}
