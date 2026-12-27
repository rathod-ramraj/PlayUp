import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ResponsiveGlassButton as GlassButton } from './ResponsiveGlass';

const SHARE_URL = 'https://playupp.pages.dev/';
const SHARE_TITLE = 'PlayUp — Live Sports & TV Channels';
const SHARE_TEXT = 'Watch live cricket, football, sports and TV channels in HD on PlayUp!';
const FALLBACK_QR = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(SHARE_URL)}&color=27272a`;

function ShareSiteWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrSrc, setQrSrc] = useState('/public/playup-qr.png?v=3');
  const drawerRef = useRef(null);
  const scrimRef = useRef(null);
  const copyBtnRef = useRef(null);
  const lastFocusedRef = useRef(null);
  const copyTimeoutRef = useRef(null);

  const openModal = useCallback(() => {
    lastFocusedRef.current = document.activeElement;
    setIsOpen(true);
    setTimeout(() => {
      try {
        copyBtnRef.current?.focus();
      } catch (_) {}
    }, 80);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    if (lastFocusedRef.current && typeof lastFocusedRef.current.focus === 'function') {
      try {
        lastFocusedRef.current.focus();
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyStyle = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };

    html.classList.add('share-modal-open');
    body.classList.add('share-modal-open');
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      html.classList.remove('share-modal-open');
      body.classList.remove('share-modal-open');
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyStyle.overflow;
      body.style.position = prevBodyStyle.position;
      body.style.top = prevBodyStyle.top;
      body.style.left = prevBodyStyle.left;
      body.style.right = prevBodyStyle.right;
      body.style.width = prevBodyStyle.width;
      try {
        window.scrollTo({ top: scrollY, left: 0, behavior: 'instant' });
      } catch (_) {
        window.scrollTo(0, scrollY);
      }
    };
  }, [isOpen, closeModal]);

  useEffect(() => () => {
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
  }, []);

  const showCopiedState = useCallback(() => {
    setCopied(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(25);
      } catch (_) {}
    }
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setCopied(false), 2200);
  }, []);

  const handleCopy = useCallback(() => {
    const fallbackCopy = () => {
      const input = document.createElement('textarea');
      input.value = SHARE_URL;
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      input.style.top = '0';
      document.body.appendChild(input);
      input.focus();
      input.select();
      try {
        if (document.execCommand('copy')) showCopiedState();
      } catch (_) {}
      document.body.removeChild(input);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(SHARE_URL)
        .then(showCopiedState)
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }, [showCopiedState]);

  const handleNativeShare = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: SHARE_TITLE,
          text: SHARE_TEXT,
          url: SHARE_URL,
        })
        .catch(() => {});
    } else {
      handleCopy();
    }
  }, [handleCopy]);

  const handleDrawerKeyDown = (e) => {
    if (e.key !== 'Tab' || !drawerRef.current) return;
    const focusables = drawerRef.current.querySelectorAll('button:not([disabled]), [tabindex="0"]');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleDrawerTransitionEnd = (e) => {
    if (e.target !== drawerRef.current || !isOpen || !drawerRef.current) return;
    drawerRef.current.querySelectorAll('[data-glass-host]').forEach((el) => {
      el.dispatchEvent(new Event('glass-measure'));
    });
  };

  return (
    <>
      <button
        type="button"
        className={`playup-share-tab${isOpen ? ' is-open' : ''}`}
        id="playupShareTab"
        aria-label="Share PlayUp"
        aria-expanded={isOpen ? 'true' : 'false'}
        title="Share PlayUp"
        onClick={openModal}
      >
        <div className="playup-share-tab-inner">
          <span className="playup-share-tab-bar" aria-hidden="true" />
          <div className="playup-share-tab-icon" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </div>
          <div className="playup-share-tab-labels">
            <span className="playup-share-tab-sub">PLAYUP</span>
            <span className="playup-share-tab-text">SHARE</span>
          </div>
        </div>
      </button>

      <div
        ref={scrimRef}
        className={`playup-share-scrim${isOpen ? ' is-open' : ''}`}
        aria-hidden={!isOpen}
        onClick={closeModal}
      />

      <div
        ref={drawerRef}
        className={`playup-share-drawer${isOpen ? ' is-open' : ''}`}
        id="playupShareModalOverlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="playupShareTitle"
        aria-hidden={!isOpen}
        onClick={(e) => {
          if (e.target === drawerRef.current) closeModal();
        }}
        onKeyDown={handleDrawerKeyDown}
        onTransitionEnd={handleDrawerTransitionEnd}
      >
        <div className="playup-share-modal" role="document">
          <div className="playup-share-drawer-header">
            <h2 className="playup-share-title" id="playupShareTitle">
              <span className="playup-title-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </span>
              <span>Share PlayUp</span>
            </h2>
            <GlassButton
              size="sm"
              surface="liquid"
              tint={0}
              className="playup-share-btn playup-share-close"
              id="playupShareCloseBtn"
              aria-label="Close share drawer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                closeModal();
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </GlassButton>
          </div>

          <p className="playup-share-subtitle">Share PlayUp with your friends</p>

          <div className="playup-modal-stagger">
            <div className="playup-share-qr-wrap">
              <img
                className="playup-share-qr-img"
                id="playupShareQrImg"
                src={qrSrc}
                alt="PlayUp QR Code"
                onError={() => {
                  if (qrSrc !== FALLBACK_QR) setQrSrc(FALLBACK_QR);
                }}
              />
            </div>
          </div>

          <div className="playup-modal-stagger">
            <div
              className="playup-share-url-box"
              title="Click to copy link"
              id="playupShareUrlPreview"
              role="button"
              tabIndex={0}
              aria-label="Copy website URL"
              onClick={handleCopy}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCopy();
                }
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <span>{SHARE_URL}</span>
            </div>
          </div>

          <div className="playup-modal-stagger">
            <div className="playup-share-actions">
              <GlassButton
                ref={copyBtnRef}
                size="md"
                surface="liquid"
                tint={0}
                className={`playup-share-btn playup-share-btn-copy${copied ? ' is-copied' : ''}`}
                id="playupShareCopyBtn"
                onClick={handleCopy}
              >
                <span className="playup-btn-icon-wrap" id="playupShareCopyIcon">
                  {copied ? (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#4ade80"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                </span>
                <span id="playupShareCopyText">{copied ? 'Copied!' : 'Copy Link'}</span>
              </GlassButton>

              <GlassButton
                size="md"
                surface="liquid"
                tint={0}
                className="playup-share-btn playup-share-btn-native"
                id="playupShareNativeBtn"
                onClick={handleNativeShare}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span>Share via...</span>
              </GlassButton>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(ShareSiteWidget);
