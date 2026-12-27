import { memo, useEffect, useState } from 'react';
import { IframePlayer } from '../../services/playerCore';
import { ResponsiveGlassButton as GlassButton } from '../common/ResponsiveGlass';

function ChannelLinkIcon() {
  return (
    <svg
      className="ch-link-icon"
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function StarSportsSection({ data, activeChannelId, onSelectSportsChannel }) {
  const [sortedChannels, setSortedChannels] = useState(null);

  useEffect(() => {
    const chList = data && Array.isArray(data.channels) ? data.channels : [];
    if (chList.length === 0) {
      setSortedChannels([]);
      return undefined;
    }

    let cancelled = false;
    setSortedChannels(chList.map((ch) => ({ ch, active: true })));

    // Probe channel health in parallel and re-sort (active on top, inactive at bottom)
    const probes = chList.map((ch) => {
      if (!ch || !ch.stream_url) return Promise.resolve({ ch, active: false });
      const cookie = ch.cookie && ch.cookie.startsWith('__hdnea__=') ? ch.cookie.slice(10) : ch.cookie || '';
      const probeUrl = `${ch.stream_url}${ch.stream_url.includes('?') ? '&' : '?'}__hdnea__=${cookie}`;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = setTimeout(() => ctrl?.abort(), 2500);

      return fetch(probeUrl, { method: 'HEAD', mode: 'cors', signal: ctrl ? ctrl.signal : undefined })
        .then((res) => {
          clearTimeout(tid);
          return { ch, active: res.ok };
        })
        .catch(() => {
          clearTimeout(tid);
          return { ch, active: false };
        });
    });

    Promise.all(probes).then((results) => {
      if (cancelled) return;
      const activeItems = [];
      const inactiveItems = [];
      results.forEach((item) => {
        if (!item.ch || !item.ch.id) return;
        if (item.active) activeItems.push({ ch: item.ch, active: true });
        else inactiveItems.push({ ch: item.ch, active: false });
      });
      setSortedChannels(activeItems.concat(inactiveItems));
    });

    return () => {
      cancelled = true;
    };
  }, [data]);

  const hidden = sortedChannels !== null && sortedChannels.length === 0;

  return (
    <>
      <div className="divider" id="sportsDivider" style={hidden ? { display: 'none' } : undefined} />
      <div className="section" id="sportsChannelsCol" style={hidden ? { display: 'none' } : undefined}>
        <div className="s-label">
          Star &amp; Sony Sports
        </div>
        <div className="s-title">Switch instantly</div>
        <div className="s-desc">Tap any channel to start watching. If one stream fails, try another channel.</div>
        <div className="match-card">
          <div className="match-card-header">
            <div className="match-card-title">24/7 Sports Streams</div>
            <div className="match-card-badge">ONLINE</div>
          </div>
          <div className="ch-grid" id="sportsChGrid">
            {sortedChannels === null ? (
              <div style={{ padding: 16, color: 'var(--text-3)', fontSize: 13, gridColumn: '1/-1', textAlign: 'center' }}>
                Loading sports channels...
              </div>
            ) : (
              sortedChannels.map(({ ch, active }) => {
                if (!ch || !ch.id) return null;
                const sid = `sports_${String(ch.id).toLowerCase()}`;
                const streamIframeUrl = `/cricket/sports.html?id=${encodeURIComponent(ch.id)}`;
                const isSelected = activeChannelId === sid;
                const chObj = {
                  id: sid,
                  name: ch.name || ch.id,
                  type: 'iframe',
                  iframeSrc: streamIframeUrl,
                  category: 'Sports HD',
                  _meta: {
                    name: ch.name || ch.id,
                    sub: active ? 'Sports HD Live' : 'Offline / Inactive',
                  },
                };
                return (
                  <GlassButton
                    key={sid}
                    size="xl"
                    icon={<ChannelLinkIcon />}
                    iconPosition="start"
                    className={`ch-btn${active ? '' : ' ch-offline'}${isSelected ? ' active' : ''}`}
                    data-id={sid}
                    aria-pressed={isSelected ? 'true' : 'false'}
                    style={active ? undefined : { opacity: 0.55 }}
                    onClick={() => onSelectSportsChannel(chObj)}
                    onMouseEnter={() => {
                      if (document.documentElement.classList.contains('perf-streaming')) return;
                      IframePlayer.preconnect(streamIframeUrl);
                    }}
                  >
                    <span className="ch-btn-label">{ch.name || ch.id}</span>
                  </GlassButton>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(StarSportsSection);
