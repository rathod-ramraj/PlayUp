import { memo } from 'react';
import { ResponsiveGlassCard as GlassCard } from '../common/ResponsiveGlass';

function FeaturesSection() {
  return (
    <>
      <div className="section" id="features">
        <div className="s-label">Why PlayUp</div>
        <div className="s-title">Built for how you watch</div>
        <div className="s-desc">Live channels, on-demand titles, and a player that just works.</div>
        <div className="feat-grid">
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <div className="feat-title">Crystal HD Quality</div>
            <div className="feat-desc">Live sports and on-demand titles in sharp HD with smooth, adaptive playback.</div>
          </GlassCard>
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c93cff" strokeWidth="2" strokeLinecap="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div className="feat-title">Instant Load</div>
            <div className="feat-desc">Streams start in under a second. No waiting, no buffering, no frustration.</div>
          </GlassCard>
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round">
                <rect x="2" y="7" width="20" height="14" rx="2" />
                <path d="M16 2L12 7 8 2" />
              </svg>
            </div>
            <div className="feat-title">Reliable &amp; Stable</div>
            <div className="feat-desc">Backup streams ensure you stay connected even when one source goes down.</div>
          </GlassCard>
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round">
                <rect x="5" y="2" width="14" height="20" rx="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>
            <div className="feat-title">Works on Mobile</div>
            <div className="feat-desc">Fully responsive. Watch comfortably on any device, any screen size.</div>
          </GlassCard>
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="feat-title">Always Live</div>
            <div className="feat-desc">24/7 live channels plus movies and series whenever you want them.</div>
          </GlassCard>
          <GlassCard className="feat-card match-glass-card">
            <div className="feat-icon">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
            <div className="feat-title">Multi-Server Feeds</div>
            <div className="feat-desc">Multiple high-speed backup stream feeds for uninterrupted sports and live TV entertainment.</div>
          </GlassCard>
        </div>
      </div>

      <div className="divider" />

      <div className="alt-section">
        <div className="alt-row">
          <div className="alt-text">
            <div className="s-label" style={{ marginBottom: 12 }}>
              HD Streaming
            </div>
            <h3>
              Every frame, delivered in <span className="g">crystal clarity</span>
            </h3>
            <p>
              Our adaptive stream engine detects your connection and serves the highest quality your network can handle
              - from 480p all the way to full 1080p HD.
            </p>
            <ul className="alt-check-list">
              <li>
                <div className="chk">
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                Adaptive bitrate for smooth playback
              </li>
              <li>
                <div className="chk">
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                HD 720p and 1080p on supported channels
              </li>
              <li>
                <div className="chk">
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                Low-latency pipeline - under 3 seconds
              </li>
            </ul>
          </div>
          <div className="alt-visual-card">
            <div className="alt-screen">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="rgba(255,255,255,.12)" style={{ position: 'relative', zIndex: 1 }}>
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <div className="alt-screen-bar">
              <div className="live-badge" style={{ fontSize: 10, padding: '2px 8px' }}>
                <div className="live-dot" />
                Live
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Sky Sports · 1080p · HD</span>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: '#10b981', fontWeight: 600 }}>2.1s latency</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(FeaturesSection);
