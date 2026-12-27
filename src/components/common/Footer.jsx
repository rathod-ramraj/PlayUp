import { memo } from 'react';
import { ResponsiveGlassButton as GlassButton } from './ResponsiveGlass';

function GitHubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

function Footer() {
  return (
    <footer>
      <div>
        <div className="footer-brand">PlayUp</div>
        <div className="footer-copy">Free live TV and on-demand streaming. No signup required.</div>
        <div style={{ marginTop: 14 }}>
          <GlassButton asChild size="xl" surface="liquid" tint={0} icon={<GitHubIcon />} iconPosition="start">
            <a
              href="https://github.com/rathod-ramraj/PlayUp"
              target="_blank"
              rel="noopener noreferrer"
              className="btn footer-github-btn"
            >
              Free &amp; Open Source on GitHub · Contribute
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ opacity: 0.7 }}
                aria-hidden="true"
              >
                <path d="M7 17l9.2-9.2M17 17V8H8" />
              </svg>
            </a>
          </GlassButton>
        </div>
      </div>
      <div className="footer-meta">
        <div>
          <strong>Made with ❤️ by DIAMOND STAR</strong>
        </div>
        <div>Disclaimer: We only link to streams available on the internet. We do not host any content.</div>
      </div>
    </footer>
  );
}

export default memo(Footer);
