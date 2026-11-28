import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PlayerLiveBadge from './PlayerLiveBadge';
import { useLiveUsers } from '../../hooks/useLiveUsers';

export default function Navbar({ variant = 'home' }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const liveCountText = useLiveUsers();

  useEffect(() => {
    const onDocClick = (e) => {
      if (!e.target.closest('#site-nav')) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleHashClick = (e, sel) => {
    if (variant !== 'home') return;
    e.preventDefault();
    e.stopPropagation();
    const target = document.querySelector(sel);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.history && window.history.pushState && target.id) {
        window.history.pushState(null, '', '#' + target.id);
      }
    }
    setMenuOpen(false);
  };

  if (variant === 'matches') {
    return (
      <nav id="site-nav">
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
          <div className={`nav-menu${menuOpen ? ' is-open' : ''}`} id="navMenu" onClick={() => setMenuOpen(false)}>
            <Link to="/" className="nav-link nav-hide-desktop">
              Home
            </Link>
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
          <button
            type="button"
            className={`nav-toggle${menuOpen ? ' is-active' : ''}`}
            id="navToggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen ? 'true' : 'false'}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
          >
            <span className="nav-toggle-icon">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav id="site-nav">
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
        <div className={`nav-menu${menuOpen ? ' is-open' : ''}`} id="navMenu">
          <Link to="/cricket/playup.html" className="nav-link" onClick={() => setMenuOpen(false)}>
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
            onClick={() => setMenuOpen(false)}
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
            onClick={() => setMenuOpen(false)}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }} aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>Contribute</span>
          </a>
        </div>
        <Link to="/cricket/playup.html" className="nav-link nav-channels-mobile">
          Change Version
        </Link>
        <a href="#live-matches" className="nav-link nav-cta" onClick={(e) => handleHashClick(e, '#live-matches')}>
          Live Matches
        </a>
        <button
          type="button"
          className={`nav-toggle${menuOpen ? ' is-active' : ''}`}
          id="navToggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen ? 'true' : 'false'}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
        >
          <span className="nav-toggle-icon">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>
    </nav>
  );
}
