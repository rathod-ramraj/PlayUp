/**
 * Sports & Match API Service
 * Centralizes primary + secondary fallback fetching and match/stream normalization.
 */

export const SPORTS_CAROUSEL_APIS = [
  {
    key: 'cricket',
    url: 'https://sonujson-v5.pages.dev/Data/events/cricket.json',
    secondaryUrl: 'https://raw.githubusercontent.com/dilzyking/allrounderlive/main/api/cricket.json',
    gridId: 'cricketMatchesGrid',
    sectionId: 'cricket-matches',
    dividerId: 'cricketDivider',
    label: 'Cricket Tournaments',
    dividerLabel: 'Live Cricket',
    title: 'Live Cricket Matches',
    desc: 'Tap any live match stream to start watching immediately in HD quality.',
    streamPrefix: 'cricket_m_',
    idPrefix: 'ck',
    category: 'Cricket',
    emptyText: 'No live cricket matches scheduled right now.',
    loadingText: 'Loading live cricket matches...',
    scrollLeftId: 'scrollCricketLeft',
    scrollRightId: 'scrollCricketRight',
  },
  {
    key: 'willow',
    url: 'https://sonujson-v5.pages.dev/Data/willow.json',
    secondaryUrl: null,
    gridId: 'willowMatchesGrid',
    sectionId: 'live-matches',
    dividerId: 'willowDivider',
    label: 'Willow Cricket',
    dividerLabel: 'Willow Live',
    title: 'Willow Matches',
    desc: 'Official Willow cricket streams and multi-server tournament feeds.',
    streamPrefix: 'willow_m_',
    idPrefix: 'wl',
    category: 'Willow Cricket',
    emptyText: 'No live Willow matches scheduled right now.',
    loadingText: 'Loading Willow matches...',
    scrollLeftId: 'scrollWillowLeft',
    scrollRightId: 'scrollWillowRight',
  },
  {
    key: 'fancode',
    url: 'https://raw.githubusercontent.com/kajju027/Fancode-Events-Json/refs/heads/main/fancode.json?t=1794558070732',
    secondaryUrl: 'https://sportlink-fancode10.pages.dev/fan.json',
    gridId: 'fancodeMatchesGrid',
    sectionId: 'fancode-matches',
    dividerId: 'fancodeDivider',
    label: 'FanCode Live',
    dividerLabel: 'FanCode Live',
    title: 'FanCode Matches',
    desc: 'Exclusive live cricket, football, kabaddi & multi-sport streams from FanCode.',
    streamPrefix: 'fancode_m_',
    idPrefix: 'fc',
    category: 'FanCode',
    emptyText: 'No live FanCode matches scheduled right now.',
    loadingText: 'Loading FanCode matches...',
    scrollLeftId: 'scrollFancodeLeft',
    scrollRightId: 'scrollFancodeRight',
  },
  {
    key: 'sonyliv',
    url: 'https://raw.githubusercontent.com/kajju027/SonyLiv-Events-Json/refs/heads/main/sonyliv.json?t=1794558070733',
    secondaryUrl: null,
    gridId: 'sonylivMatchesGrid',
    sectionId: 'sonyliv-matches',
    dividerId: 'sonylivDivider',
    label: 'Sony LIV Sports',
    dividerLabel: 'Sony LIV Sports',
    title: 'Sony LIV Matches',
    desc: 'Live coverage of international cricket, tennis, UEFA & racing on Sony LIV.',
    streamPrefix: 'sonyliv_m_',
    idPrefix: 'sl',
    category: 'Sony LIV',
    emptyText: 'No live Sony LIV matches scheduled right now.',
    loadingText: 'Loading Sony LIV matches...',
    scrollLeftId: 'scrollSonylivLeft',
    scrollRightId: 'scrollSonylivRight',
  },
  {
    key: 'football',
    url: 'https://sonujson-v5.pages.dev/Data/events/football.json',
    secondaryUrl: 'https://allrounderlive.in/api/football.json',
    gridId: 'footballMatchesGrid',
    sectionId: 'football-matches',
    dividerId: 'footballDivider',
    label: 'Football Tournaments',
    dividerLabel: 'Live Football',
    title: 'Live Football Matches',
    desc: 'Premier League, Champions League, La Liga & international football streams.',
    streamPrefix: 'football_m_',
    idPrefix: 'fb',
    category: 'Football',
    emptyText: 'No live football matches scheduled right now.',
    loadingText: 'Loading football matches...',
    scrollLeftId: 'scrollFootballLeft',
    scrollRightId: 'scrollFootballRight',
  },
  {
    key: 'worldSports',
    url: 'https://matchdekho.in/api/world-sports.json',
    secondaryUrl: 'https://allrounderlive.in/api/world-sports.json',
    gridId: 'worldSportsGrid',
    sectionId: 'world-sports',
    dividerId: 'worldSportsDivider',
    label: 'Global Sports',
    dividerLabel: 'World Sports',
    title: 'Live World Sports',
    desc: 'Football, tennis, basketball & international live tournament streams.',
    streamPrefix: 'world_m_',
    idPrefix: 'ws',
    category: 'World Sports',
    emptyText: 'No live world sports matches scheduled right now. Check back soon!',
    loadingText: 'Loading world sports...',
    scrollLeftId: 'scrollWorldSportsLeft',
    scrollRightId: 'scrollWorldSportsRight',
  },
];

export const SPORTS_CHANNELS_APIS = [
  'https://allrounder2-0.pages.dev/api/sports.json',
  'https://allrounder3-0.pages.dev/api/sports.json',
  'https://sonujson-v6.pages.dev/Data/sports.json',
];

export const SPORTS_CHANNELS_API = SPORTS_CHANNELS_APIS[0];

export function fetchWithTimeout(url, ms = 4500, options = {}) {
  return new Promise((resolve, reject) => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => {
      if (ctrl) ctrl.abort();
      reject(new Error('timeout'));
    }, ms);
    const opts = { mode: 'cors', ...options };
    if (ctrl) opts.signal = ctrl.signal;
    fetch(url, opts)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function extractRawMatchArray(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.events)) return data.events;
  if (data && Array.isArray(data.matches)) return data.matches;
  if (data && Array.isArray(data.Matches)) return data.Matches;
  return [];
}

export function fetchSportsWithFallback(primaryUrl, secondaryUrl = null, timeoutMs = 4500) {
  return fetchWithTimeout(primaryUrl, timeoutMs)
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then((data) => {
      const matches = extractRawMatchArray(data);
      if ((!matches || matches.length === 0) && secondaryUrl) {
        throw new Error('Empty matches, fallback to secondary');
      }
      return data;
    })
    .catch((err) => {
      if (secondaryUrl) {
        return fetchWithTimeout(secondaryUrl, timeoutMs).then((res) => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        });
      }
      throw err;
    });
}

export function fetchFeaturedCricketMatches() {
  return fetchWithTimeout('/api/cricket', 3500)
    .then((r) => r.json())
    .then((d) => {
      if (d && d.success && Array.isArray(d.matches)) return d.matches;
      if (Array.isArray(d)) return d;
      return null;
    })
    .catch(() =>
      fetchWithTimeout('https://ondemand.st/papi/matches/all', 3500)
        .then((r) => r.json())
        .then((matches) => {
          if (!Array.isArray(matches)) return null;
          return matches
            .filter((m) => {
              const cat = (m.category || '').toLowerCase();
              const lgn = (m.league || '').toLowerCase();
              const ttl = (m.title || '').toLowerCase();
              return cat === 'cricket' || lgn.includes('cricket') || ttl.includes('cricket');
            })
            .map((m) => {
              const streams = [];
              if (m.embedUrl) streams.push({ id: m.id, name: m.title || 'Main Stream', iframe: m.embedUrl });
              if (Array.isArray(m.substreams)) {
                m.substreams.forEach((sub) => {
                  if (sub.iframe) {
                    streams.push({
                      id: sub.id || `${m.id}-${sub.name}`,
                      name: sub.name || 'Stream',
                      iframe: sub.iframe,
                    });
                  }
                });
              }
              return {
                id: m.id,
                title: m.title,
                league: m.league || 'Cricket',
                status: m.status || 'live',
                poster: m.poster || '',
                teams: m.teams || {},
                streams,
              };
            });
        })
        .catch(() => null)
    );
}

export async function fetchSportsChannelsList() {
  for (const endpoint of SPORTS_CHANNELS_APIS) {
    try {
      const res = await fetchWithTimeout(endpoint, 4000, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && Array.isArray(data.channels) && data.channels.length > 0) {
        return data;
      }
    } catch (_) {
      // try next mirror endpoint
    }
  }
  return null;
}

export function formatLogoUrl(url) {
  if (!url) return '';
  let s = String(url).replace(/^http:\/\//i, 'https://');
  if (s.includes('api.sofascore.com')) {
    s = s.replace('api.sofascore.com', 'img.sofascore.com').replace(/\/dark$/, '');
  }
  if (s.includes('origin-staticv2.sonyliv.com')) {
    s = s.replace('origin-staticv2.sonyliv.com', 'images.slivcdn.com');
  }
  return s;
}

/**
 * Normalizes a match item across any sports JSON endpoint for Carousel cards.
 */
export function parseCarouselMatch(m, opts, mIdx, allowNonLiveStreams = false) {
  if (!m) return null;
  const statusRaw = String(m.status || (m.event && m.event.status) || 'upcoming').toLowerCase();
  const isLive = statusRaw === 'live' || statusRaw.includes('in progress');
  const isEnded = statusRaw === 'ended' || statusRaw.includes('completed') || statusRaw.includes('finished');
  const isUpcoming = !isLive && !isEnded;

  const ev = m.event || {};
  const teamA = ev.teamA || m.team_1 || m.team1 || m.teamA || '';
  const teamB = ev.teamB || m.team_2 || m.team2 || m.teamB || '';
  const tournamentName =
    m.series || ev.name || m.league || m.tournament || m.event_name || m.category || m.sport || opts.category;
  const tournamentLogo = formatLogoUrl(ev.logo || m.logo);
  const fallbackLogo = opts.fallbackLogo || '/public/favicon.png';
  const flagA = formatLogoUrl(ev.teamAFlag || m.teamAFlag || m.team1Flag) || tournamentLogo || fallbackLogo;
  const flagB = formatLogoUrl(ev.teamBFlag || m.teamBFlag || m.team2Flag) || tournamentLogo || fallbackLogo;

  let matchTitle = '';
  if (teamA && teamB) {
    matchTitle = `${teamA} vs ${teamB}${tournamentName ? ` (${tournamentName})` : ''}`;
  } else if (m.match_name && m.event_name) {
    matchTitle = `${m.event_name} — ${m.match_name}`;
  } else {
    matchTitle = m.title || m.event_name || m.name || `${opts.category} Match`;
  }

  const posterUrl = formatLogoUrl(m.thumbnail || m.image || m.src || m.poster || m.cover_image || '');

  let timeStr = m.time || m.startTime || '';
  if (!timeStr && ev.startTimeIST) {
    const tParts = ev.startTimeIST.split(' ');
    timeStr = tParts.length >= 3 ? `${tParts[1].replace(/:\d{2}$/, '')} ${tParts[2]}` : ev.startTimeIST;
  }

  const mId =
    m.id !== undefined && m.id !== null
      ? m.id
      : m.match_id !== undefined && m.match_id !== null
        ? m.match_id
        : `${opts.idPrefix}_${mIdx}`;

  const drmKey = m.drm_key || m.key || m.drmKey || '';
  const servers = [];

  function addServer(sLabel, url, sKey, sIdx, sKeyVal) {
    if (!url || typeof url !== 'string') return;
    let cleanUrl = url.trim();
    if (cleanUrl.startsWith('//')) cleanUrl = `https:${cleanUrl}`;
    else if (cleanUrl.startsWith('/')) cleanUrl = `https://allrounderlive.in${cleanUrl}`;

    const uniqueIdx = servers.length;
    const streamId = `${opts.streamPrefix}${mId}_${uniqueIdx}`;
    const keyVal = sKeyVal || drmKey;
    const isMpd = cleanUrl.includes('.mpd');
    const isM3u8 = cleanUrl.includes('.m3u8');

    let streamIframeUrl = '';
    if (opts.playupMode) {
      streamIframeUrl =
        isMpd || isM3u8 || keyVal
          ? `/cricket/willow.html?mpd=${encodeURIComponent(cleanUrl)}${
              keyVal ? `&key=${encodeURIComponent(keyVal)}` : ''
            }&title=${encodeURIComponent(matchTitle)}`
          : cleanUrl;
    } else if (isMpd || keyVal) {
      streamIframeUrl = `/cricket/willow.html?id=${encodeURIComponent(mId)}&s=${uniqueIdx + 1}&mpd=${encodeURIComponent(
        cleanUrl
      )}${keyVal ? `&key=${encodeURIComponent(keyVal)}` : ''}&title=${encodeURIComponent(matchTitle)}`;
    } else {
      streamIframeUrl = cleanUrl;
    }

    const chObj = {
      id: streamId,
      name: `${matchTitle} (${sLabel})`,
      type: isM3u8 && !keyVal ? 'hls' : 'iframe',
      url: cleanUrl,
      iframeSrc: streamIframeUrl,
      category: opts.category,
    };

    const metaLogo =
      tournamentLogo && tournamentLogo !== 'favicon.png' && tournamentLogo !== '/public/favicon.png'
        ? tournamentLogo
        : flagA;

    servers.push({
      key: sKey,
      label: sLabel,
      streamId,
      url: cleanUrl,
      playUrl: streamIframeUrl,
      chObj,
      meta: {
        name: matchTitle,
        sub: `${sLabel} · ${opts.category} Live`,
        logo: metaLogo,
      },
      tag: `${isMpd ? 'DASH' : isM3u8 ? 'HLS' : 'HD'}${keyVal ? ' • DRM' : ''}`,
    });
  }

  let sCounter = 0;
  if (m.auto_streams && typeof m.auto_streams === 'object') {
    Object.keys(m.auto_streams).forEach((lang) => {
      const langObj = m.auto_streams[lang];
      if (langObj && langObj.streams && typeof langObj.streams === 'object') {
        Object.keys(langObj.streams).forEach((res) => {
          const sUrl = langObj.streams[res];
          if (sUrl && typeof sUrl === 'string') {
            addServer(`${lang} ${res}`, sUrl, `server${sCounter + 1}`, sCounter, '');
            sCounter++;
          }
        });
      }
    });
  }

  if (Array.isArray(m.dashStreams) && m.dashStreams.length > 0) {
    m.dashStreams.forEach((s, sIdx) => {
      const sUrl = s.url || s.manifest || s.stream || s.src;
      const sLabel = s.title || s.name || `Server ${sIdx + 1}`;
      addServer(sLabel, sUrl, `server${sIdx + 1}`, sIdx, s.key || '');
    });
  } else if (Array.isArray(m.streams) && m.streams.length > 0) {
    m.streams.forEach((s, sIdx) => {
      const url = typeof s === 'string' ? s : s && (s.link || s.url || s.manifest || s.stream || s.src);
      const sLabel = s && s.title ? s.title : s && s.name ? s.name : `Server ${sIdx + 1}`;
      const sKey = s && (s.api || s.key) ? s.api || s.key : '';
      addServer(sLabel, url, `server${sIdx + 1}`, sIdx, sKey);
    });
  } else if (typeof m.streams === 'object' && m.streams !== null) {
    Object.keys(m.streams).forEach((k, sIdx) => {
      const url = m.streams[k];
      if (url && typeof url === 'string') addServer(k, url, `server${sIdx + 1}`, sIdx, '');
    });
  } else if (typeof m.CnpTV === 'object' && m.CnpTV !== null) {
    Object.keys(m.CnpTV).forEach((k, sIdx) => {
      const url = m.CnpTV[k];
      let sLabel = `Server ${sIdx + 1}`;
      if (opts.playupMode) {
        if (k.includes('cloudfront')) sLabel += ' (CF)';
        else if (k.includes('fastly')) sLabel += ' (Fastly)';
        else if (k.includes('amazon')) sLabel += ' (AWS)';
        else if (k.includes('akamai')) sLabel += ' (Akamai)';
      }
      addServer(sLabel, url, k, sIdx, '');
    });
  }

  if (servers.length === 0) {
    if (m.video_url) addServer('Server 1 (Direct)', m.video_url, 'server1', 0, drmKey);
    if (m.dai_url && m.dai_url !== m.video_url) addServer('Server 2 (DAI)', m.dai_url, 'server2', 1, drmKey);
    if (m.pub_url && m.pub_url !== m.video_url && m.pub_url !== m.dai_url)
      addServer('Server 3 (Pub)', m.pub_url, 'server3', 2, drmKey);
    const singleUrl =
      m.stream_url || m.url || m.mpd || m.m3u8 || m.stream || m.adfree_url || m.stream_link || m.page_url || m.embedUrl || m.iframe;
    if (singleUrl && servers.length === 0) {
      addServer('Live Feed', singleUrl, 'server1', 0, drmKey);
    }
  }

  return {
    id: mId,
    isLive,
    isEnded,
    isUpcoming,
    matchTitle,
    tournamentName,
    tournamentLogo,
    teamA,
    teamB,
    flagA,
    flagB,
    posterUrl,
    timeStr,
    servers,
    playable: (isLive || allowNonLiveStreams) && servers.length > 0,
    _raw: m,
  };
}

export function sortNormalizedMatches(list) {
  const live = list.filter((m) => m.isLive);
  const upcoming = list.filter((m) => m.isUpcoming);
  const ended = list.filter((m) => m.isEnded);
  return live.concat(upcoming).concat(ended);
}

/** Matches Hub (/matches) helpers */
export function extractHubStreams(m) {
  if (Array.isArray(m.dashStreams) && m.dashStreams.length > 0) return m.dashStreams;
  const streams = [];
  const drmKey = m.drm_key || m.key || m.drmKey || '';
  const rawServers = m.CnpTV || m.streams || m.servers || m.links || {};

  if (Array.isArray(rawServers)) {
    rawServers.forEach((s, sIdx) => {
      const url = typeof s === 'string' ? s : s && (s.url || s.manifest || s.stream || s.src);
      if (!url) return;
      const title = s && s.name ? s.name : `Server ${sIdx + 1}`;
      streams.push({
        title,
        type: url.includes('.mpd') ? 'dash' : url.includes('.m3u8') ? 'hls' : 'embed',
        url,
        key: s && s.key ? s.key : drmKey,
      });
    });
  } else if (typeof rawServers === 'object' && rawServers !== null) {
    Object.keys(rawServers).forEach((k, sIdx) => {
      const url = rawServers[k];
      if (!url || typeof url !== 'string') return;
      let label = `Server ${sIdx + 1}`;
      if (k.includes('fastly')) label = 'Fastly HD';
      else if (k.includes('amazon')) label = 'Amazon HD';
      else if (k.includes('akamai')) label = 'Akamai HD';
      else if (k.includes('cloudfront')) label = 'Cloudfront HD';
      else if (k.includes('server')) label = k.replace(/_/g, ' ').toUpperCase();
      streams.push({
        title: label,
        type: url.includes('.mpd') ? 'dash' : url.includes('.m3u8') ? 'hls' : 'embed',
        url,
        key: drmKey,
      });
    });
  }
  return streams;
}

export function normalizeHubMatch(m, idx) {
  const id = m.id !== undefined && m.id !== null ? String(m.id) : `match_${idx}`;
  const statusRaw = (m.status || '').toLowerCase();
  const isLive = statusRaw === 'live';
  const status = isLive ? 'live' : 'upcoming';
  const title = m.event_name || m.title || 'Cricket Match';

  let teamA = 'TBA';
  let teamB = 'TBA';
  let eventName = title;

  if (m.event && (m.event.teamA || m.event.teamB)) {
    teamA = m.event.teamA || 'TBA';
    teamB = m.event.teamB || 'TBA';
    eventName = m.event.name || title;
  } else {
    const dashParts = title.split(/\s*[-–—]\s*/);
    const vsPart = dashParts.find((p) => /\bvs\b/i.test(p)) || title;
    const vsSplit = vsPart.split(/\s+vs\s+/i);
    if (vsSplit.length >= 2) {
      teamA = vsSplit[0].trim();
      teamB = vsSplit[1].trim();
      if (dashParts.length > 1) {
        eventName = dashParts.filter((p) => !/\bvs\b/i.test(p)).join(' - ');
      }
    } else if (dashParts.length > 1) {
      teamA = dashParts[0].trim();
      teamB = dashParts[dashParts.length - 1].trim();
      eventName = dashParts.slice(0, -1).join(' - ');
    } else {
      teamA = title;
      teamB = 'Live';
    }
  }

  const image = m.image || (m.event && (m.event.logo || m.event.teamAFlag)) || '/public/favicon.png';
  const flagA = (m.event && m.event.teamAFlag) || image;
  const flagB = (m.event && m.event.teamBFlag) || image;
  const time = m.time || (m.event && m.event.startTimeIST ? m.event.startTimeIST.replace(/:\d{2}\s/, ' ') : 'Live Now');

  return {
    id,
    title,
    status,
    event: {
      name: eventName,
      teamA,
      teamB,
      teamAFlag: flagA,
      teamBFlag: flagB,
      logo: image,
      startTimeIST: time,
    },
    dashStreams: extractHubStreams(m),
    raw: m,
  };
}

export async function fetchHubMatches() {
  const endpoints = [
    'https://sonujson-v5.pages.dev/Data/willow.json',
    'https://sonujson-v3.pages.dev/Data/willow.json',
    '/api/cricket',
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const data = await res.json();
      const list = Array.isArray(data) ? data : data && Array.isArray(data.Matches) ? data.Matches : null;
      if (list && list.length > 0) {
        const normalized = list.map(normalizeHubMatch);
        const live = normalized.filter((m) => m.status === 'live');
        const upcoming = normalized.filter((m) => m.status !== 'live');
        return live.concat(upcoming);
      }
    } catch (_) {
      // try next fallback
    }
  }
  return null;
}

const LIVE_MATCH_SECTION_SELECTORS = [
  '#live-matches',
  '#cricket-matches',
  '#fancode-matches',
  '#sonyliv-matches',
  '#football-matches',
  '#world-sports',
  '#liveMatchesSection',
];

/**
 * Resolves a Home section selector to a visible DOM element, falling back
 * across rendered match carousels when `#live-matches` is hidden/unmounted.
 */
export function resolveHomeSectionTarget(sel) {
  if (typeof document === 'undefined' || !sel) return null;
  if (typeof sel !== 'string') return sel;
  const direct = document.querySelector(sel);
  if (direct && direct.getClientRects().length > 0) return direct;
  if (sel === '#live-matches') {
    for (const candidateSel of LIVE_MATCH_SECTION_SELECTORS) {
      const el = document.querySelector(candidateSel);
      if (el && el.getClientRects().length > 0) return el;
    }
  }
  return null;
}

/**
 * Smoothly scrolls to a visible Home section or routes to `/matches` when
 * no live-match carousels are mounted on Home.
 */
export function scrollToHomeSection(sel, fallbackNavigate) {
  const target = resolveHomeSectionTarget(sel);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.history && window.history.pushState && target.id) {
      window.history.pushState(null, '', '#' + target.id);
    }
    return true;
  }
  if (sel === '#live-matches' && typeof fallbackNavigate === 'function') {
    fallbackNavigate('/matches');
    return true;
  }
  return false;
}
