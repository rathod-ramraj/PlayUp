import { useEffect, useRef, useState } from 'react';

const CELL_SIZE = 40;

function measureGrid(host) {
  if (typeof window === 'undefined') {
    return { cols: 36, rows: 24, height: 960 };
  }
  const parent = host?.parentElement;
  const width = Math.max(window.innerWidth, parent?.clientWidth || 0);
  const height = Math.max(
    window.innerHeight,
    Math.ceil(parent?.getBoundingClientRect().height || 0)
  );
  const rawCols = Math.ceil(width / CELL_SIZE) + 1;
  const cols = rawCols % 2 === 0 ? rawCols + 1 : rawCols;
  const rows = Math.ceil(height / CELL_SIZE) + 1;
  return { cols, rows, height };
}

export default function BgGrid() {
  const ref = useRef(null);
  const [{ cols, rows, height }, setDims] = useState(() => measureGrid(null));

  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    const update = () => {
      const next = measureGrid(el);
      setDims((prev) =>
        prev.cols === next.cols && prev.rows === next.rows && prev.height === next.height
          ? prev
          : next
      );
    };

    update();
    window.addEventListener('resize', update, { passive: true });
    let ro;
    if (parent && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(parent);
    }
    return () => {
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, []);

  const trackWidth = cols * CELL_SIZE;
  const trackHeight = rows * CELL_SIZE;
  const edgeRows = Math.min(4, Math.max(1, Math.floor(rows / 4)));

  return (
    <div ref={ref} aria-hidden className="bg-grid" style={{ height }}>
      <div
        className="bg-grid-track"
        style={{ width: trackWidth, height: trackHeight }}
      >
        {Array.from({ length: rows }, (_, r) => {
          const opacity = Number(
            Math.min(1, r / edgeRows, (rows - 1 - r) / edgeRows).toFixed(3)
          );
          return (
            <span
              key={`h-${r}`}
              className="bg-grid-line-x"
              style={{ top: r * CELL_SIZE, opacity }}
            />
          );
        })}
        {Array.from({ length: cols }, (_, c) => {
          const dx = Math.abs(c - (cols - 1) / 2) / (cols / 2);
          const opacity = Number(Math.min(1, Math.max(0, (1 - dx) / 0.38)).toFixed(3));
          return (
            <span
              key={`v-${c}`}
              className="bg-grid-line-y"
              style={{ left: c * CELL_SIZE, opacity }}
            />
          );
        })}
      </div>
    </div>
  );
}
