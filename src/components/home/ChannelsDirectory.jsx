import { useMemo } from 'react';
import { cleanChannelName, getMeta, isMatchChannel } from '../../services/channelsApi';
import { IframePlayer } from '../../services/playerCore';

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

export default function ChannelsDirectory({
  channels,
  metaMap,
  activeChannelId,
  featuredMatches,
  onSelectChannel,
  onSelectFeaturedStream,
}) {
  const visibleChannels = useMemo(
    () => (channels || []).filter((ch) => !isMatchChannel(ch)),
    [channels]
  );

  const validMatches = useMemo(() => {
    if (!Array.isArray(featuredMatches) || featuredMatches.length === 0) return [];
    return featuredMatches.filter(
      (match) => match && match.title && Array.isArray(match.streams) && match.streams.some((s) => s && s.iframe)
    );
  }, [featuredMatches]);

  const hasMatches = validMatches.length > 0;

  return (
    <div className="section" id="channels">
      <div className={`stream-directory-grid${hasMatches ? ' has-matches' : ''}`} id="streamDirectoryGrid">
        {/* LEFT SIDE: Live Channels */}
        <div className="stream-col" id="channelsCol">
          <div className="s-label" style={{ color: '#3b82f6' }}>
            Live Channels
          </div>
          <div className="s-title">Switch instantly</div>
          <div className="s-desc">Tap any channel to start watching. If one stream fails, try another channel.</div>
          <div className="match-card">
            <div className="match-card-header">
              <div className="match-card-title">24/7 TV Streams</div>
              <div className="match-card-badge">ONLINE</div>
            </div>
            <div className="ch-grid" id="chGrid">
              {visibleChannels.length === 0 ? (
                <div style={{ width: '100%', textAlign: 'center', padding: 40, color: 'var(--text-3)', fontSize: 14 }}>
                  No channels available
                </div>
              ) : (
                visibleChannels.map((ch) => {
                  const meta = getMeta(ch.id, metaMap);
                  const label = cleanChannelName(meta.name || ch.name || ch.id);
                  const isActive = activeChannelId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`ch-btn${isActive ? ' active' : ''}`}
                      data-id={ch.id}
                      aria-pressed={isActive ? 'true' : 'false'}
                      onClick={() => onSelectChannel(ch.id)}
                      onMouseEnter={() => {
                        if (document.documentElement.classList.contains('perf-streaming')) return;
                        if (ch.iframeSrc) IframePlayer.preconnect(ch.iframeSrc);
                      }}
                    >
                      <ChannelLinkIcon />
                      <span className="ch-btn-label">{label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Live & Upcoming Matches */}
        <div className="stream-col" id="liveMatchesSection" style={{ display: hasMatches ? '' : 'none' }}>
          <div className="s-label">Live &amp; Upcoming Matches</div>
          <div className="s-title">Featured Matches</div>
          <div className="s-desc">Tap any stream channel inside a match card to watch immediately.</div>

          <div
            id="liveMatchesGrid"
            className="match-grid"
            style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 20 }}
          >
            {validMatches.map((match, mIdx) => {
              const streams = (match.streams || []).filter((s) => s && s.iframe);
              if (streams.length === 0) return null;
              return (
                <div key={match.id || mIdx} className="match-card">
                  <div className="match-card-header">
                    <div className="match-card-title">{match.title}</div>
                    <div className="match-card-badge">{(match.status || 'LIVE').toUpperCase()}</div>
                  </div>
                  <div className="match-card-streams">
                    {streams.map((stream, sIdx) => {
                      const cleanName = stream.name || `Stream ${sIdx + 1}`;
                      const cid = `cricket_dyn_${match.id || mIdx}_${sIdx}`;
                      const isActive = activeChannelId === cid;
                      const chObj = {
                        id: cid,
                        name: cleanName,
                        type: 'iframe',
                        iframeSrc: stream.iframe,
                        _meta: { name: cleanName, sub: match.title },
                      };
                      return (
                        <button
                          key={cid}
                          type="button"
                          className={`ch-btn match-stream-btn${isActive ? ' active' : ''}`}
                          data-id={cid}
                          aria-pressed={isActive ? 'true' : 'false'}
                          onClick={() => onSelectFeaturedStream(chObj)}
                        >
                          <ChannelLinkIcon />
                          <span className="ch-btn-label">{cleanName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
