import { useCallback, useSyncExternalStore } from 'react';

export const LIQUID_GLASS_STORAGE_KEY = 'playup_liquid_glass';

const listeners = new Set();

function readStoredSetting() {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(LIQUID_GLASS_STORAGE_KEY) !== '0';
  } catch (_) {
    return true;
  }
}

let currentEnabled = readStoredSetting();

export function applyLiquidGlassPreference(enabled) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('glass-effects-off', !enabled);
}

if (typeof document !== 'undefined') {
  applyLiquidGlassPreference(currentEnabled);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== LIQUID_GLASS_STORAGE_KEY) return;
    const next = event.newValue !== '0';
    if (next === currentEnabled) return;
    currentEnabled = next;
    applyLiquidGlassPreference(currentEnabled);
    listeners.forEach((cb) => cb());
  });
}

export function getLiquidGlassEnabled() {
  return currentEnabled;
}

export function setLiquidGlassEnabled(next) {
  const normalized = Boolean(next);
  if (normalized === currentEnabled) return;
  currentEnabled = normalized;
  try {
    window.localStorage.setItem(LIQUID_GLASS_STORAGE_KEY, normalized ? '1' : '0');
  } catch (_) {}
  applyLiquidGlassPreference(normalized);
  listeners.forEach((cb) => cb());
}

function subscribe(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot() {
  return currentEnabled;
}

function getServerSnapshot() {
  return true;
}

/** Global persistent preference for Liquid Glass effects, animations, and hover interactions. */
export function useLiquidGlassEnabled() {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setEnabled = useCallback((next) => {
    setLiquidGlassEnabled(next);
  }, []);
  return [enabled, setEnabled];
}
