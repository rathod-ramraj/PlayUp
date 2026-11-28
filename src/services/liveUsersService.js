/**
 * Live Users Counter Service - Unique browser session presence tracking.
 * Uses persistent browser session ID, multi-tab leader election, BroadcastChannel, and heartbeats.
 */

const HEARTBEAT_INTERVAL = 12000;
const API_URL = '/api/live-users';
const TAB_ID = 'tab_' + Math.random().toString(36).substring(2, 9);
const STORAGE_KEY_SID = 'playup_browser_sid';
const STORAGE_KEY_LAST_SEEN = 'playup_browser_last_seen';
const STORAGE_KEY_COUNT = 'playup_live_count';
const STORAGE_KEY_LEADER = 'playup_leader_tab';
const STORAGE_KEY_LEADER_TIME = 'playup_leader_time';
const SESSION_TTL = 30 * 60 * 1000;

let timerId = null;
let lastCount = 0;
let isLeader = false;
let started = false;
const subscribers = new Set();
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('playup_live_users') : null;

export function formatUserCount(num) {
  const n = typeof num !== 'number' || Number.isNaN(num) || num < 0 ? 0 : num;
  return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString();
}

export function getInitialLiveCount() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_COUNT);
    if (stored) {
      const n = parseInt(stored, 10);
      if (!Number.isNaN(n)) return formatUserCount(n);
    }
  } catch (_) {}
  return '1';
}

function getBrowserSessionId() {
  const now = Date.now();
  let sid = null;
  try {
    const lastSeen = parseInt(localStorage.getItem(STORAGE_KEY_LAST_SEEN) || '0', 10);
    sid = localStorage.getItem(STORAGE_KEY_SID);
    if (!sid || Number.isNaN(lastSeen) || now - lastSeen > SESSION_TTL) {
      sid = 's_' + Math.random().toString(36).substring(2, 11) + now.toString(36);
      localStorage.setItem(STORAGE_KEY_SID, sid);
    }
    localStorage.setItem(STORAGE_KEY_LAST_SEEN, String(now));
  } catch (_) {
    sid = 's_' + Math.random().toString(36).substring(2, 11) + now.toString(36);
  }
  return sid;
}

function notifySubscribers(count) {
  const n = typeof count !== 'number' || Number.isNaN(count) ? 0 : count;
  lastCount = n;
  const formatted = formatUserCount(n);
  subscribers.forEach((cb) => {
    try {
      cb(formatted, n);
    } catch (_) {}
  });
}

function broadcastCount(count) {
  notifySubscribers(count);
  try {
    localStorage.setItem(STORAGE_KEY_COUNT, String(count));
  } catch (_) {}
  if (bc) {
    try {
      bc.postMessage({ type: 'COUNT_UPDATE', count });
    } catch (_) {}
  }
}

function checkIsLeader() {
  try {
    const now = Date.now();
    const currentLeader = localStorage.getItem(STORAGE_KEY_LEADER);
    const leaderTime = parseInt(localStorage.getItem(STORAGE_KEY_LEADER_TIME) || '0', 10);
    if (!currentLeader || currentLeader === TAB_ID || now - leaderTime > 16000) {
      localStorage.setItem(STORAGE_KEY_LEADER, TAB_ID);
      localStorage.setItem(STORAGE_KEY_LEADER_TIME, String(now));
      isLeader = true;
      return true;
    }
    isLeader = false;
    return false;
  } catch (_) {
    isLeader = true;
    return true;
  }
}

export function sendHeartbeat(action) {
  const sid = getBrowserSessionId();
  let url = `${API_URL}?sid=${encodeURIComponent(sid)}`;

  if (action === 'leave') {
    url += '&action=leave';
    const payload = JSON.stringify({ action: 'leave', sid });
    if (navigator.sendBeacon) {
      try {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(url, blob);
        return;
      } catch (_) {}
    }
    fetch(url, { method: 'POST', body: payload, keepalive: true, credentials: 'omit' }).catch(() => {});
    return;
  }

  if (!checkIsLeader()) {
    try {
      const cached = parseInt(localStorage.getItem(STORAGE_KEY_COUNT) || '0', 10);
      if (!Number.isNaN(cached)) notifySubscribers(cached);
    } catch (_) {}
    return;
  }

  fetch(url, {
    method: 'GET',
    headers: { 'Cache-Control': 'no-cache' },
    credentials: 'omit',
  })
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then((data) => {
      if (data && typeof data.activeUsers === 'number') {
        broadcastCount(data.activeUsers);
      }
    })
    .catch(() => {
      if (lastCount >= 0) notifySubscribers(lastCount);
    });
}

function initListeners() {
  if (started) return;
  started = true;

  if (bc) {
    bc.onmessage = (e) => {
      if (e.data && e.data.type === 'COUNT_UPDATE' && typeof e.data.count === 'number') {
        notifySubscribers(e.data.count);
      } else if (e.data && e.data.type === 'LEADER_LEFT') {
        setTimeout(() => sendHeartbeat(), 200);
      }
    };
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY_COUNT && e.newValue) {
      const count = parseInt(e.newValue, 10);
      if (!Number.isNaN(count)) notifySubscribers(count);
    }
  });

  window.addEventListener('pagehide', () => {
    if (isLeader) {
      try {
        localStorage.removeItem(STORAGE_KEY_LEADER);
        localStorage.removeItem(STORAGE_KEY_LEADER_TIME);
      } catch (_) {}
      if (bc) {
        try {
          bc.postMessage({ type: 'LEADER_LEFT' });
        } catch (_) {}
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      sendHeartbeat();
    }
  });

  sendHeartbeat();
  if (timerId) clearInterval(timerId);
  timerId = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
}

export function subscribeLiveUsers(callback) {
  initListeners();
  subscribers.add(callback);
  try {
    const cached = parseInt(localStorage.getItem(STORAGE_KEY_COUNT) || '0', 10);
    if (!Number.isNaN(cached) && cached > 0) {
      callback(formatUserCount(cached), cached);
    }
  } catch (_) {}
  return () => {
    subscribers.delete(callback);
  };
}
