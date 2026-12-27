import { memo, useEffect, useRef, useState } from 'react';

function OneFlixFab() {
  const fabRef = useRef(null);
  const [compact, setCompact] = useState(false);
  const [imgSrc, setImgSrc] = useState('/public/oneflix-icon.png');

  useEffect(() => {
    const morphStart = 24;
    const morphEnd = 220;
    let morph = 0;
    let rafId = 0;
    let animating = false;
    const reduced =
      window.matchMedia &&
      (window.matchMedia('(max-width: 768px)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const scrollTarget = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      return Math.min(1, Math.max(0, (y - morphStart) / (morphEnd - morphStart)));
    };

    const applyMorph = (value) => {
      if (fabRef.current) {
        fabRef.current.style.setProperty('--oneflix-morph', String(value));
      }
      const nextCompact = value > 0.94;
      setCompact((prev) => (prev === nextCompact ? prev : nextCompact));
    };

    if (reduced) {
      const onScrollLite = () => {
        const target = scrollTarget() > 0.5 ? 1 : 0;
        applyMorph(target);
      };
      window.addEventListener('scroll', onScrollLite, { passive: true });
      onScrollLite();
      return () => {
        window.removeEventListener('scroll', onScrollLite);
      };
    }

    const tick = () => {
      const target = scrollTarget();
      morph += (target - morph) * 0.085;
      if (Math.abs(target - morph) < 0.0015) morph = target;
      applyMorph(morph);
      if (Math.abs(target - morph) > 0.0015) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        animating = false;
      }
    };

    const kick = () => {
      if (!animating) {
        animating = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('scroll', kick, { passive: true });
    applyMorph(scrollTarget());
    kick();

    return () => {
      window.removeEventListener('scroll', kick);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <a
      ref={fabRef}
      href="https://oneflixx.pages.dev/"
      target="_blank"
      rel="noopener noreferrer"
      id="oneflix-fab"
      className={`oneflix-fab${compact ? ' is-compact' : ''}`}
      aria-label="OneFlix - Free Movies & Series"
    >
      <img
        src={imgSrc}
        alt="OneFlix"
        className="oneflix-fab-logo"
        width="18"
        height="18"
        onError={() => {
          if (imgSrc !== '/oneflix-icon.png') setImgSrc('/oneflix-icon.png');
        }}
      />
      <span className="oneflix-fab-label">OneFlix</span>
    </a>
  );
}

export default memo(OneFlixFab);
