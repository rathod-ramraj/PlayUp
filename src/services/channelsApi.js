import { fetchWithTimeout } from './sportsApi';

export const FIRST_CHANNEL = {
  id: 'sonyeng',
  name: 'Sony Liv English',
  subtitle: 'Sony Liv English',
  category: 'Live Channel',
  type: 'iframe',
  iframeSrc: 'https://playupp.pages.dev/cricket/sonyLivEng',
};

export const FALLBACK_CHANNELS = [
  { id: 'eng', name: 'Main 1', type: 'iframe', iframeSrc: 'https://allrounder3-0.pages.dev/eng' },
  { id: 'main2', name: 'Main 2', type: 'iframe', iframeSrc: 'https://allrounder3-0.pages.dev/cricket/sony-3' },
  { id: 'sony1', name: 'Main 3', type: 'iframe', iframeSrc: 'https://matcheslinkz.pages.dev/sony-1' },
  { id: 'sony3', name: 'Main 4', type: 'iframe', iframeSrc: 'https://matcheslinkz.pages.dev/sony-3' },
  { id: 'main5', name: 'Main 5', type: 'iframe', iframeSrc: 'https://embed.st/embed/admin/admin-willow-cricket/1' },
  { id: 'fox1hd', name: 'Fox 501 HD', type: 'iframe', iframeSrc: 'https://embed.st/embed/admin/ppv-fox-cricket/1' },
  { id: 'fox2hd', name: 'Fox 501 HD 2', type: 'iframe', iframeSrc: 'https://embed.st/embed/admin/ppv-fox-cricket/2' },
  { id: 'cricbuzz', name: 'Cricbuzz 1', type: 'iframe', iframeSrc: 'https://1freecdn.xyz/hembedplayer/csstream1/1/960/540' },
  { id: 'cricbuzz2', name: 'Cricbuzz 2', type: 'iframe', iframeSrc: 'https://1freecdn.xyz/hembedplayer/csstream4/1/960/540' },
  { id: 'willow', name: 'willow', type: 'iframe', iframeSrc: 'https://embedindia.st/embed/247-willow' },
  { id: 'willow2', name: 'Willow 2', type: 'iframe', iframeSrc: 'https://embed.st/embed/admin/admin-willow-cricket/4' },
  { id: 'willow3', name: 'Willow 3', type: 'iframe', iframeSrc: 'https://allrounder3-0.pages.dev/cricket/willow' },
  { id: 'zee', name: 'Zee Cinema', type: 'iframe', iframeSrc: 'https://zee-seven.vercel.app/' },
];

export const INITIAL_VISIBLE_CHANNELS = [
  { id: 'sonyeng', name: 'Sony Liv English' },
  { id: 'eng', name: 'Main 1' },
  { id: 'main2', name: 'Main 2' },
  { id: 'sony1', name: 'Main 3' },
  { id: 'sony3', name: 'Main 4' },
  { id: 'main5', name: 'Main 5' },
  { id: 'fox1hd', name: 'Fox 501 HD' },
  { id: 'fox2hd', name: 'Fox 501 HD 2' },
  { id: 'cricbuzz', name: 'Cricbuzz 1' },
  { id: 'cricbuzz2', name: 'Cricbuzz 2' },
  { id: 'willow', name: 'willow' },
  { id: 'willow2', name: 'Willow 2' },
  { id: 'willow3', name: 'Willow 3' },
  { id: 'zee', name: 'Zee Cinema' },
];

export const ALIAS_MAP = {
  cricbuzzlive: 'cricbuzz',
  'cricbuzz-live': 'cricbuzz',
  cricbuzz_live: 'cricbuzz',
  'cricbuzz live': 'cricbuzz',
  'willow-sports': 'willowsports',
  willowextra: 'willowsports',
  'prime-eng': 'prime_eng',
  'tnt-1': 'tnt1',
  tnt_1: 'tnt1',
  'tnt 1': 'tnt1',
};

export const BASE_META = {
  star2eng: { name: 'Star Sports 2 English', sub: 'Star Sports 2 · English' },
  star2hindi: { name: 'Star Sports 2 Hindi', sub: 'Star Sports 2 · Hindi' },
  star1eng: { name: 'Star Sports 1 HD English', sub: 'Star Sports 1 · English' },
  star1hindi: { name: 'Star Sports 1 HD Hindi', sub: 'Star Sports 1 · Hindi' },
  prime_eng: { name: 'Prime English', sub: 'Prime · English' },
  eng: { name: 'Main 1', sub: 'Main 1' },
  starhindi: { name: 'Star Sports HD Hindi', sub: 'Hindi Commentary' },
  star_hindi: { name: 'Star Sports HD Hindi', sub: 'Hindi Commentary' },
  hindi: { name: 'Star Sports HD Hindi', sub: 'Hindi Commentary' },
  star_tamil: { name: 'Star Sports HD Tamil', sub: 'Tamil HD' },
  star1tel: { name: 'Star Sports 1 HD Telugu', sub: 'Star Sports 1 · Telugu' },
  willow: { name: 'Willow', sub: 'Cricket Live' },
  willow2: { name: 'Willow 2', sub: 'Cricket Live' },
  willow_cricket: { name: 'Willow Cricket Player', sub: 'Willow Cricket' },
  sliv1: { name: 'Sony LIV English', sub: 'Sony LIV · English' },
  sliv3: { name: 'Sony LIV Hindi', sub: 'Sony LIV · Hindi' },
  sonyeng: { name: 'Sony Liv English', sub: 'Sony Liv English' },
  shamshad: { name: 'Shamshad TV', sub: 'Live Stream' },
  willowsports: { name: 'Main 3', sub: 'Main 3' },
  main2: { name: 'Main 2', sub: 'Main 2' },
  main3: { name: 'Main 4', sub: 'Main 4' },
  fifa_hindi: { name: 'Main 5', sub: 'Main 5' },
  willow_cricbuzz: { name: 'Willow Cricbuzz', sub: 'Cricket Live' },
  skysports_cricket: { name: 'Sky Sports Cricket', sub: 'Cricket Live' },
  fox501: { name: 'Fox 501 HD Live', sub: 'Fox Sports · HD' },
  fc1: { name: 'FanCode FC1', sub: 'FanCode Live' },
  hindi_mobile: { name: 'Hindi Mobile Only', sub: 'Hindi Commentary' },
  sony_ten_eng: { name: 'Sony Ten English', sub: 'Sony Ten · English' },
  skysports: { name: 'Sky Sports', sub: 'Sky Sports Live' },
  willow_ios: { name: 'Willow iOS', sub: 'Willow Live' },
  tnt1: { name: 'TNT Sports 1 Live', sub: 'TNT Sports' },
  tnt4: { name: 'TNT Sports 4', sub: 'TNT Sports' },
  tnt2: { name: 'TNT Sports 2', sub: 'TNT Sports' },
  skynz: { name: 'Sky Sports Live', sub: 'Sky Sports · Live' },
  kayohin: { name: 'Kayo Hindi', sub: 'Hindi Commentary' },
  star: { name: 'Star Sports', sub: 'India Coverage' },
  zee: { name: 'Zee Cinema', sub: 'Premium Movie' },
  crichd: { name: 'CricHD', sub: 'HD Cricket' },
  sonyliv: { name: 'Sony LIV', sub: 'Sony Sports' },
};

export function cleanChannelName(name) {
  if (!name) return name;
  if (/tnt\s*sports/i.test(name)) return name;
  if (/fox\s*501/i.test(name)) return name;
  return name
    .replace(/\bHD\s+1\b/gi, 'HD')
    .replace(/\b1\s+HD\b/gi, 'HD')
    .replace(/\bLive\s+1\b/gi, 'Live')
    .replace(/\bSports\s+1\b(?!\s+HD)/gi, 'Sports')
    .replace(/\s+1\s+(English|Hindi|Telugu|Tamil)\b/gi, (m, lang) => (/HD\s+1\s+/i.test(name) ? m : ' ' + lang));
}

export function getMeta(id, dynamicMeta = {}) {
  const safeId = id ? String(id) : '';
  const m = dynamicMeta[safeId] || BASE_META[safeId] || { name: safeId.toUpperCase(), sub: 'Live Channel' };
  return { name: cleanChannelName(m.name), sub: m.sub, logo: m.logo || '/public/favicon.png' };
}

export function sortChannels(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (item && item.id && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export function isMatchChannel(ch) {
  if (!ch || !ch.id) return false;
  const id = String(ch.id).toLowerCase();
  if (id.startsWith('cine_dyn_') || id.startsWith('cricket_dyn_') || id.startsWith('willow_m_')) return true;
  const excluded = ['hindi_mobile', 'fc1', 'willow_cricbuzz', 'sony_ten_eng', 'skysports', 'willow_ios'];
  return excluded.includes(id);
}

export async function loadChannelsDirectory() {
  try {
    let data = null;
    try {
      const res = await fetchWithTimeout('/channels.json', 3500);
      if (res.ok) data = await res.json();
    } catch (_) {
      const res2 = await fetchWithTimeout('./channels.json', 3500);
      if (res2.ok) data = await res2.json();
    }

    const jsonList = data && Array.isArray(data.channels) ? data.channels : [];
    const dynamicMeta = {};
    let localChannels = [];

    if (jsonList.length > 0) {
      jsonList.forEach((c) => {
        if (c && c.id && c.active !== false) {
          const rawId = String(c.id).trim();
          const lowerId = rawId.toLowerCase();
          const canonId = ALIAS_MAP[lowerId] || lowerId;
          const metaObj = {
            name: c.name || c.id,
            sub: c.subtitle || c.category || 'Live Channel',
          };
          dynamicMeta[rawId] = metaObj;
          dynamicMeta[lowerId] = metaObj;
          dynamicMeta[canonId] = metaObj;

          localChannels.push({
            id: canonId,
            name: c.name || c.id,
            type: c.type || 'iframe',
            iframeSrc: c.streamUrl || c.iframeSrc,
            category: c.category,
          });
        }
      });
    } else {
      localChannels = [...FALLBACK_CHANNELS];
    }

    const seen = new Set();
    const normalized = [];
    for (const item of localChannels) {
      const key = String(item.id || '').toLowerCase();
      const canon = ALIAS_MAP[key] || key;
      if (seen.has(canon)) continue;
      seen.add(canon);
      normalized.push({ ...item, id: canon });
    }

    return { channels: sortChannels(normalized), metaMap: dynamicMeta };
  } catch (err) {
    console.error('Channel fetch error:', err);
    return { channels: sortChannels(FALLBACK_CHANNELS), metaMap: {} };
  }
}

export async function fetchStreamById(id) {
  const res = await fetch('https://allrounderid2.pages.dev/id.json');
  const data = await res.json();
  if (!data || !Array.isArray(data.iframes)) {
    throw new Error('Invalid response');
  }
  const match = data.iframes.find((item) => String(item.id).toLowerCase() === String(id).toLowerCase());
  if (!match || !match.iframeSrc) {
    throw new Error('Stream not found');
  }
  return match.iframeSrc;
}
