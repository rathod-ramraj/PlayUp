export default function DevtoolsBlockOverlay({ open }) {
  return (
    <div id="dt-block" className={open ? 'show' : ''}>
      <svg
        width="52"
        height="52"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
      </svg>
      <h2>Access Restricted</h2>
      <p>This function is not allowed here.</p>
      <p style={{ fontSize: 13, color: 'var(--text-3)' }}>Please close Developer Tools to continue watching.</p>
    </div>
  );
}
