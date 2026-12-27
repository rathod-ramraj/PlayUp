import { useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PlayerLiveBadge from './PlayerLiveBadge';
import { GlassLayer } from '../liquid-glass/glass-layer';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '../liquid-glass/glass-dropdown-menu';
import { useLiveUsers } from '../../hooks/useLiveUsers';

function ChevronDownIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

function LiveMatchesIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ChannelsIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 2l-4 5-4-5" />
    </svg>
  );
}

function VersionIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 12 12 17 22 12" />
      <polyline points="2 17 12 22 22 17" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

export default function Navbar({ variant = 'home' }) {
  const navRef = useRef(null);
  const navigate = useNavigate();
  const liveCountText = useLiveUsers();

  const handleNavAnimationEnd = useCallback(() => {
    navRef.current?.dispatchEvent(new Event('glass-measure'));
  }, []);

  const scrollToSection = useCallback((sel) => {
    const target = document.querySelector(sel);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.history && window.history.pushState && target.id) {
        window.history.pushState(null, '', '#' + target.id);
      }
    }
  }, []);

  const handleHashClick = (e, sel) => {
    if (variant !== 'home') return;
    e.preventDefault();
    e.stopPropagation();
    scrollToSection(sel);
  };

  const openExternal = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (variant === 'matches') {
    return (
      <nav id="site-nav" ref={navRef} data-glass-host="" onAnimationEnd={handleNavAnimationEnd}>
        <GlassLayer surface="hybrid" swell={false} pull={false} />
        <Link to="/" className="nav-logo" id="navLogoHome">
          <span className="nav-logo-text">PlayUp</span>
          <div className="live-badge" title="Live Views">
            <svg
              className="view-eye-icon"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span id="navLiveUsersCount">{liveCountText}</span>
          </div>
        </Link>
        <div className="nav-right">
          <div className="nav-menu" id="navMenu">
            <Link to="/#channels" className="nav-link">
              Channels
            </Link>
            <Link to="/cricket/playup.html" className="nav-link">
              New Version
            </Link>
            <a href="https://oneflixx.pages.dev/" className="nav-link" target="_blank" rel="noopener noreferrer">
              OneFlix
            </a>
          </div>
          <Link to="/matches" className="nav-link nav-cta active">
            Live Matches
          </Link>
          <div className="nav-mobile-dropdown">
            <GlassDropdownMenu over="edge" presentation="popover">
              <GlassDropdownMenuTrigger className="nav-mobile-options-btn">
                Options
                <ChevronDownIcon />
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="nav-mobile-menu-content">
                <GlassDropdownMenuItem onSelect={() => navigate('/')}>
                  <HomeIcon />
                  Home
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => navigate('/matches')}>
                  <LiveMatchesIcon />
                  Live Matches
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => navigate('/#channels')}>
                  <ChannelsIcon />
                  Channels
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => navigate('/cricket/playup.html')}>
                  <VersionIcon />
                  New Version
                </GlassDropdownMenuItem>
                <GlassDropdownMenuSeparator />
                <GlassDropdownMenuItem onSelect={() => openExternal('https://oneflixx.pages.dev/')}>
                  <ExternalIcon />
                  OneFlix
                </GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav id="site-nav" ref={navRef} data-glass-host="" onAnimationEnd={handleNavAnimationEnd}>
      <GlassLayer surface="hybrid" swell={false} pull={false} />
      <a
        href="#"
        className="nav-logo"
        id="navLogoHome"
        onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        <span className="nav-logo-text">PlayUp</span>
        <PlayerLiveBadge inNav />
      </a>
      <div className="nav-right">
        <div className="nav-menu" id="navMenu">
          <Link to="/cricket/playup.html" className="nav-link">
            Change Version
          </Link>
          <a href="#channels" className="nav-link" onClick={(e) => handleHashClick(e, '#channels')}>
            Channels
          </a>
          <a
            href="https://oneflixx.pages.dev/"
            className="nav-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            OneFlix
          </a>
          <a
            href="https://github.com/rathod-ramraj/PlayUp"
            className="nav-link"
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            title="Contribute on GitHub"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }} aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>Contribute</span>
          </a>
        </div>
        <a href="#live-matches" className="nav-link nav-cta" onClick={(e) => handleHashClick(e, '#live-matches')}>
          Live Matches
        </a>
        <div className="nav-mobile-dropdown">
          <GlassDropdownMenu over="edge" presentation="popover">
            <GlassDropdownMenuTrigger className="nav-mobile-options-btn">
              Options
              <ChevronDownIcon />
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="end" className="nav-mobile-menu-content">
              <GlassDropdownMenuItem onSelect={() => scrollToSection('#live-matches')}>
                <LiveMatchesIcon />
                Live Matches
              </GlassDropdownMenuItem>
              <GlassDropdownMenuItem onSelect={() => scrollToSection('#channels')}>
                <ChannelsIcon />
                Channels
              </GlassDropdownMenuItem>
              <GlassDropdownMenuItem onSelect={() => navigate('/cricket/playup.html')}>
                <VersionIcon />
                Change Version
              </GlassDropdownMenuItem>
              <GlassDropdownMenuItem onSelect={() => openExternal('https://oneflixx.pages.dev/')}>
                <ExternalIcon />
                OneFlix
              </GlassDropdownMenuItem>
              <GlassDropdownMenuSeparator />
              <GlassDropdownMenuItem onSelect={() => openExternal('https://github.com/rathod-ramraj/PlayUp')}>
                <GitHubIcon />
                Contribute
              </GlassDropdownMenuItem>
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
        </div>
      </div>
    </nav>
  );
}
