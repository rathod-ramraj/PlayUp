import { useSyncExternalStore } from 'react';

const MOBILE_QUERY = '(max-width: 768px)';

function subscribe(callback) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia(MOBILE_QUERY);
  if (mq.addEventListener) {
    mq.addEventListener('change', callback);
    return () => mq.removeEventListener('change', callback);
  }
  mq.addListener(callback);
  return () => mq.removeListener(callback);
}

function getSnapshot() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

/**
 * Returns true on mobile viewports (<= 768px) so heavy WebGL Liquid Glass
 * can be skipped in favor of lightweight CSS surfaces without altering desktop.
 */
export function useIsMobileGlass() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
