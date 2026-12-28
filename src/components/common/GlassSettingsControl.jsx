import { memo, useEffect, useRef, useState } from 'react';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { useLiquidGlassEnabled } from '../../hooks/useLiquidGlassSetting';

function GlassSettingsControl({ className = '' }) {
  const [open, setOpen] = useState(false);
  const [glassEnabled, setGlassEnabled] = useLiquidGlassEnabled();
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`nav-settings-wrap${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className={`nav-settings-btn${open ? ' is-open' : ''}${glassEnabled ? '' : ' is-off'}`}
        aria-label="Liquid Glass Effects settings"
        aria-expanded={open}
        aria-haspopup="dialog"
        title={glassEnabled ? 'Liquid Glass Effects: On' : 'Liquid Glass Effects: Off'}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
        <span className="nav-settings-dot" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="glass-settings-popover"
          role="dialog"
          aria-label="Performance and visual settings"
        >
          <div className="glass-settings-header">
            <span className="glass-settings-title">Performance &amp; Effects</span>
            <span className={`glass-settings-status${glassEnabled ? ' is-on' : ' is-off'}`}>
              {glassEnabled ? 'Glass On' : 'Lite Mode'}
            </span>
          </div>
          <div className="playup-glass-switch">
            <Switch
              theme="dark"
              label="Liquid Glass Effects"
              description="Enable or disable animations, glass effects, and hover interactions"
              checked={glassEnabled}
              onChange={setGlassEnabled}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(GlassSettingsControl);
