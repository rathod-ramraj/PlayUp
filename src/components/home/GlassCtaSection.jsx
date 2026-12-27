import { memo } from 'react';
import { ResponsiveGlassButton as GlassButton } from '../common/ResponsiveGlass';

function GlassCtaSection({ onSmoothScroll }) {
  return (
    <div className="glass-wrap">
      <div className="glass-card">
        <div className="glass-text">
          <h2>
            Live channels &amp;
            <br />
            <span className="g">movies on demand.</span>
          </h2>
          <p>Switch channels instantly or watch live cricket matches. No account. No subscription.</p>
          <GlassButton
            asChild
            size="xl"
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            }
            iconPosition="start"
          >
            <a
              href="#player"
              className="btn btn-dark"
              onClick={(e) => {
                if (onSmoothScroll) {
                  e.preventDefault();
                  onSmoothScroll('#player');
                }
              }}
            >
              Watch Now - It&apos;s Free
            </a>
          </GlassButton>
        </div>
        <div className="glass-vis">
          <div className="glass-mock">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="live-badge">
                <div className="live-dot" />
                Live Now
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 500 }}>HD · 1080p</span>
            </div>
            <div className="glass-mock-screen">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="rgba(255,255,255,.15)">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <div className="glass-mock-footer">
              <span>Live TV</span>
              <span>Cricket · HD</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(GlassCtaSection);
