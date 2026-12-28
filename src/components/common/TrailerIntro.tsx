"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { getLiquidGlassEnabled } from "../../hooks/useLiquidGlassSetting";

export type IntroPhase = "idle" | "playing" | "leaving" | "done";

export const isIntroActive = (phase: IntroPhase) =>
  phase === "playing" || phase === "leaving";

const STAR_PATH: (string | number)[] = [
  "M", 53.2, 0.8, "Q", 54.6, -0.9, 55.2, 1,
  "C", 55.8, 9, 56.6, 21.4, 63.4, 19.6,
  "L", 100, 7.1, "L", 50, 36.2,
  "C", 42.5, 40.6, 38.9, 44.6, 38.9, 47,
  "Q", 39, 49.8, 43, 48.6, "L", 63.6, 39.9, "L", 76.8, 58,
  "Q", 78.6, 60.9, 75.3, 60.6, "L", 51.6, 56.3,
  "Q", 47.6, 55.6, 45.2, 58.7, "L", 30.6, 78.7,
  "Q", 29, 80.4, 28.4, 77.6, "L", 26, 61.4,
  "Q", 25.2, 55.8, 19.3, 57.5, "L", 0, 64.1, "L", 36, 42,
  "C", 41.5, 38.5, 44.6, 34.6, 44.6, 32.6,
  "Q", 44.4, 29.9, 40.6, 31.4, "L", 19.6, 39.9, "L", 6.4, 21.6,
  "Q", 4.9, 18.9, 9, 19.3, "L", 32.2, 23.6,
  "Q", 36.4, 24.3, 38.8, 20.9, "Z",
];

const STAR_TOP: (string | number)[] = [
  "M", 53.2, 0.8, "Q", 54.6, -0.9, 55.2, 1,
  "C", 55.8, 9, 56.6, 21.4, 63.4, 19.6,
  "L", 100, 7.1, "L", 50, 36.2, "L", 46, 38.8, "L", 41.4, 37.8,
  "Q", 44.6, 34.8, 44.6, 32.6, "Q", 44.4, 29.9, 40.6, 31.4,
  "L", 19.6, 39.9, "L", 6.4, 21.6, "Q", 4.9, 18.9, 9, 19.3,
  "L", 32.2, 23.6, "Q", 36.4, 24.3, 38.8, 20.9, "Z",
];

const STAR_BOT: (string | number)[] = [
  "M", 46, 38.8, "C", 41, 42, 38.9, 44.9, 38.9, 47,
  "Q", 39, 49.8, 43, 48.6, "L", 63.6, 39.9, "L", 76.8, 58,
  "Q", 78.6, 60.9, 75.3, 60.6, "L", 51.6, 56.3,
  "Q", 47.6, 55.6, 45.2, 58.7, "L", 30.6, 78.7,
  "Q", 29, 80.4, 28.4, 77.6, "L", 26, 61.4,
  "Q", 25.2, 55.8, 19.3, 57.5, "L", 0, 64.1, "L", 36, 42, "L", 41.4, 37.8, "Z",
];

const TYPE_OFFSETS = [0, 112, 148, 264, 382, 498];
const TYPE_TOTAL_W = 598;
const TYPE_BOUNDS = [-8, 104, 140, 256, 373, 490, 606];
const TYPE_COLS = ["#0c0c0f", "#08080a", "#0b0b0d", "#08080a", "#0b0b0d", "#0c0c0f"];
const STAR_LETTERS = [..."PlayUp"];
const ICE = "#e3f1fd";

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const easeInOutQuint = (t: number) =>
  t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
const easeInOutQuad = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

const arcHit = (
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  r: number
): [number, number] => {
  const b = -(cx * dx + cy * dy);
  const s = b - Math.sqrt(Math.max(0, b * b - (cx * cx + cy * cy - r * r)));
  return [cx + dx * s, cy + dy * s];
};

function mapPath(
  pts: (string | number)[],
  fn: (x: number, y: number) => [number, number]
): string {
  let out = "";
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (typeof p === "string") {
      out += p;
    } else {
      const [x, y] = fn(p, pts[++i] as number);
      out += `${x.toFixed(2)} ${y.toFixed(2)} `;
    }
  }
  return out;
}

export function TypeIntro({ phase, footage }: { phase: IntroPhase; footage: boolean }) {
  const rawId = useId();
  const maskId = `ti-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const startRef = useRef(0);
  const footageRef = useRef(footage);
  footageRef.current = footage;

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!isIntroActive(phase) || !svg) return;
    const now0 = performance.now();
    if (phase === "playing") startRef.current = now0;

    const els = new Map<string, Element>();
    svg.querySelectorAll("[data-p]").forEach((el) => {
      const k = (el as HTMLElement).dataset.p;
      if (k) els.set(k, el);
    });
    const attr = (k: string, a: string, v: string | number) =>
      els.get(k)?.setAttribute(a, String(v));
    const stem = (
      tx: { x: (n: number) => string; y: (n: number) => string },
      x: number,
      y0: number,
      y1: number,
      w: number
    ) =>
      `M${tx.x(x)} ${tx.y(y0 + 0.57 * w)}L${tx.x(x + w)} ${tx.y(y0)}V${tx.y(y1)}H${tx.x(x)}Z`;
    const ring = (
      tx: { x: (n: number) => string; y: (n: number) => string; k: number },
      cx: number,
      cy: number,
      r: number,
      w: number
    ) => {
      const ro = r * tx.k;
      const ri = (r - w) * tx.k;
      const y = tx.y(cy);
      return `M${tx.x(cx - r)} ${y}A${ro} ${ro} 0 1 1 ${tx.x(cx + r)} ${y}A${ro} ${ro} 0 1 1 ${tx.x(cx - r)} ${y}ZM${tx.x(cx - r + w)} ${y}A${ri} ${ri} 0 1 0 ${tx.x(cx + r - w)} ${y}A${ri} ${ri} 0 1 0 ${tx.x(cx - r + w)} ${y}Z`;
    };
    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      if (w < 0.5 || h < 0.5) return "";
      const rad = Math.min(r, w / 2, h / 2);
      return `M${x + rad} ${y}h${w - 2 * rad}a${rad} ${rad} 0 0 1 ${rad} ${rad}v${h - 2 * rad}a${rad} ${rad} 0 0 1 ${-rad} ${rad}h${2 * rad - w}a${rad} ${rad} 0 0 1 ${-rad} ${-rad}v${2 * rad - h}a${rad} ${rad} 0 0 1 ${rad} ${-rad}Z`;
    };

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = Math.max(0, now - startRef.current) / 1000;
      const leaving = phase === "leaving";
      const lt = leaving ? Math.max(0, now - now0) / 1000 : -1;
      const hasFt = leaving && footageRef.current;
      const bow = leaving && !hasFt;
      const rect = svg.getBoundingClientRect();
      const W = Math.round(rect.width);
      const H = Math.round(rect.height);
      if (!W || !H) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const maskRect = els.get("maskRect");
      if (maskRect) {
        maskRect.setAttribute("x", String(-W * 0.1));
        maskRect.setAttribute("y", String(-H * 0.1));
        maskRect.setAttribute("width", String(W * 1.2));
        maskRect.setAttribute("height", String(H * 1.2));
      }

      const nCols = TYPE_COLS.length;
      const tall = H > W;
      const scale =
        (Math.min(W * (tall ? 0.86 : 0.68), 1.15 * H) / TYPE_TOTAL_W) *
        (0.97 + 0.05 * easeOutCubic(clamp01(t / 4)));
      const baseY = H * (tall ? 0.37 : 0.39) + 52 * scale;
      const baseX = (W - TYPE_TOTAL_W * scale) / 2;

      for (let i = 0; i < nCols; i++) {
        const p =
          easeOutExpo(seg(t, 0.055 * i, 0.75 + 0.055 * i)) *
          (bow ? 1 - easeInOutCubic(seg(lt, 0.16 + 0.03 * i, 0.54 + 0.03 * i)) : 1);
        attr(
          `col${i}`,
          "d",
          p > 0
            ? `M${(W * i) / nCols - 2} ${H * (1 - p)}H${(W * (i + 1)) / nCols + 2}V${H + 1}H${(W * i) / nCols - 2}Z`
            : ""
        );
      }

      const waveT = !leaving && t > 2.3 ? (t - 2.3) % 2.4 : -1;
      const bounce = (idx: number) => {
        const e = seg(t, 1.2 + 0.055 * idx, 1.62 + 0.055 * idx);
        return Math.sin(e * Math.PI * 2) * (1 - e) ** 2 * 15 * 0.55 ** idx;
      };

      let dWhite = "";
      let dSeen = "";
      let dThrough = "";
      let dAbove = "";
      let dCards = "";
      const cardK = easeInOutQuint(seg(lt, 0.62, 1.36));

      for (let i = 0; i < nCols; i++) {
        const dist = Math.abs(i - 2);
        const rise = easeOutExpo(seg(t, 0.28 + 0.06 * i, 1.08 + 0.06 * i));
        const wave = waveT < 0 ? 0 : Math.sin(Math.PI * seg(waveT, 0.12 * i, 0.8 + 0.12 * i)) ** 2;
        const w = lerp(2.5, 20, easeInOutCubic(seg(t, 0.4 + 0.06 * i, 1.1 + 0.06 * i))) - 14.5 * wave;
        const exitR = bow ? easeInOutCubic(seg(lt, 0.025 * i, 0.3 + 0.025 * i)) : 0;
        const dy = (1 - rise) * 215 + bounce(dist) + 215 * exitR;
        const tx = {
          x: (n: number) => (baseX + (TYPE_OFFSETS[i] + n) * scale).toFixed(2),
          y: (n: number) => (baseY + (n + dy) * scale).toFixed(2),
          k: scale,
        };
        const r50 = 50 * tx.k;
        const r50i = (50 - w) * tx.k;
        const rP = 42 * tx.k;
        const rPi = (42 - w) * tx.k;
        let glyph = "";
        switch (i) {
          case 0:
            glyph = `M${tx.x(0)} ${tx.y(-152)}H${tx.x(54)}A${rP} ${rP} 0 0 1 ${tx.x(54)} ${tx.y(-68)}H${tx.x(w)}V${tx.y(0)}H${tx.x(0)}ZM${tx.x(w)} ${tx.y(-152 + w)}V${tx.y(-68 - w)}H${tx.x(54)}A${rPi} ${rPi} 0 0 0 ${tx.x(54)} ${tx.y(-152 + w)}Z`;
            break;
          case 1:
            glyph = stem(tx, 10 - w / 2, -152, 0, w);
            break;
          case 2:
            glyph = `${ring(tx, 50, -50, 50, w)}M${tx.x(100 - w)} ${tx.y(-100)}H${tx.x(100)}V${tx.y(0)}H${tx.x(100 - w)}Z`;
            break;
          case 3: {
            const [ax, ay] = arcHit(-38.3, 32.1, 0.8688, -0.4952, 50 - w);
            glyph = `M${tx.x(0)} ${tx.y(-100)}H${tx.x(w)}V${tx.y(-50)}A${r50i} ${r50i} 0 0 0 ${tx.x(100 - w)} ${tx.y(-50)}V${tx.y(-100)}H${tx.x(100)}V${tx.y(-4)}A${r50} ${r50} 0 0 1 ${tx.x(11.7)} ${tx.y(28.1)}L${tx.x(50 + ax)} ${tx.y(-4 + ay)}A${r50i} ${r50i} 0 0 0 ${tx.x(100 - w)} ${tx.y(-4)}V${tx.y(-50)}A${r50} ${r50} 0 0 1 ${tx.x(0)} ${tx.y(-50)}Z`;
            break;
          }
          case 4:
            glyph = `M${tx.x(0)} ${tx.y(-152)}H${tx.x(w)}V${tx.y(-50)}A${r50i} ${r50i} 0 0 0 ${tx.x(100 - w)} ${tx.y(-50)}V${tx.y(-152)}H${tx.x(100)}V${tx.y(-50)}A${r50} ${r50} 0 0 1 ${tx.x(0)} ${tx.y(-50)}Z`;
            break;
          default:
            glyph = stem(tx, 0, -100, 46, w) + ring(tx, 50, -50, 50, w);
        }
        dThrough += glyph;
        const wipe = hasFt ? easeInOutCubic(seg(lt, 0.1 + 0.045 * dist, 0.42 + 0.045 * dist)) : 0;
        const bx0 = baseX + TYPE_BOUNDS[i] * scale;
        const bx1 = baseX + TYPE_BOUNDS[i + 1] * scale;
        if (wipe < 1) {
          dWhite += glyph;
          dSeen += `M${bx0} ${baseY - 156 * scale}H${bx1}V${baseY + (wipe ? lerp(54, -156, wipe) : 300) * scale}H${bx0}Z`;
        }
        if (hasFt) {
          const open = easeInOutCubic(seg(lt, 0.26 + 0.045 * dist, 0.72 + 0.045 * dist));
          const spread = easeInOutQuint(seg(lt, 0.6 + 0.025 * dist, 1.26 + 0.03 * dist));
          const gap = lerp(9 * scale, -1.2, cardK);
          const x0 = lerp(bx0, (W * i) / nCols, cardK) + gap / 2;
          const x1 = lerp(bx1, (W * (i + 1)) / nCols, cardK) - gap / 2;
          const bot = lerp(baseY + 58 * scale * open, 1.02 * H, spread);
          const hgt = lerp(224 * scale, 1.04 * H, spread) * open;
          if (open > 0) dCards += roundRect(x0, bot - hgt, x1 - x0, hgt, 10 * scale * (1 - cardK));
          if (open < 1) {
            dAbove += `M${bx0} ${baseY - 160 * scale}H${bx1}V${Math.max(baseY - 160 * scale, bot - hgt + 8 * scale * open)}H${bx0}ZM${bx0} ${bot - 8 * scale * open}H${bx1}V${baseY + 60 * scale}H${bx0}Z`;
          }
        }
      }

      attr("white", "d", dWhite);
      attr("seen", "d", dSeen);
      attr("through", "d", hasFt && lt > 0.08 ? dThrough : "");
      attr("above", "d", dAbove);
      attr("cards", "d", dCards);

      const drop = seg(t, 0.95, 1.2) ** 2.2;
      const out = easeInOutCubic(seg(lt, 0, 0.22));
      const targetY = baseY + (-132 + bounce(0)) * scale;
      const sy = lerp(-60 * scale, targetY, drop) + (hasFt ? 70 * out * scale : bow ? -out * (targetY + 60 * scale) : 0);
      const rot = waveT < 0 ? -((1 - drop) * 2.2) : easeInOutQuint(seg(waveT, 0.1, 1.3)) * Math.PI * 2;
      const stretch = t < 1.2 ? 1 + 0.3 * Math.sin(Math.PI * drop) : 1 - 0.16 * Math.sin(Math.PI * seg(t, 1.2, 1.36));

      if (t < 0.95 || (hasFt && out >= 1)) {
        attr("star", "d", "");
      } else {
        const sScale = (50 * scale * (hasFt ? 1 - out : 1)) / 100;
        const c = Math.cos(rot) * sScale;
        const s = Math.sin(rot) * sScale;
        const cx = baseX + (TYPE_OFFSETS[2] + 50) * scale;
        attr(
          "star",
          "d",
          mapPath(STAR_PATH, (px, py) => {
            const ox = px - 50;
            const oy = py - 39.75;
            return [cx + (ox * c - oy * s) / Math.sqrt(stretch), sy + (ox * s + oy * c) * stretch];
          })
        );
      }
    };

    tick(now0);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  if (!isIntroActive(phase)) return null;

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="intro_svg_root"
    >
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%">
        <rect data-p="maskRect" x="-10%" y="-10%" width="120%" height="120%" fill="#fff" />
        <path data-p="through" clipPath={`url(#${maskId}a)`} fill="#000" />
        <path data-p="cards" fill="#000" />
      </mask>
      <clipPath id={`${maskId}a`}>
        <path data-p="above" />
      </clipPath>
      <clipPath id={`${maskId}s`}>
        <path data-p="seen" />
      </clipPath>
      <g mask={`url(#${maskId})`}>
        {TYPE_COLS.map((fill, i) => (
          <path key={i} data-p={`col${i}`} fill={fill} />
        ))}
      </g>
      <path data-p="white" clipPath={`url(#${maskId}s)`} fill="#f4f4f5" />
      <path data-p="star" fill={ICE} />
    </svg>
  );
}

export function StarIntro({ phase, footage }: { phase: IntroPhase; footage: boolean }) {
  const rawId = useId();
  const clipId = `si-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const startRef = useRef(0);
  const footageRef = useRef(footage);
  footageRef.current = footage;

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!isIntroActive(phase) || !svg) return;
    const now0 = performance.now();
    if (phase === "playing") startRef.current = now0;

    const els = new Map<string, Element>();
    svg.querySelectorAll("[data-p]").forEach((el) => {
      const k = (el as HTMLElement).dataset.p;
      if (k) els.set(k, el);
    });
    const attr = (k: string, a: string, v: string | number) =>
      els.get(k)?.setAttribute(a, String(v));
    const texts = [...svg.querySelectorAll("text")];
    let sizeKey = "";
    let widths: number[] = [];
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = Math.max(0, now - startRef.current) / 1000;
      const leaving = phase === "leaving";
      const lt = leaving ? Math.max(0, now - now0) / 1000 : -1;
      const hasFt = leaving && footageRef.current;
      const bow = leaving && !hasFt;
      const rect = svg.getBoundingClientRect();
      const W = Math.round(rect.width);
      const H = Math.round(rect.height);
      if (!W || !H) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const diag = Math.hypot(W, H);
      const nextKey = `${W}x${H}`;
      if (sizeKey !== nextKey) {
        sizeKey = nextKey;
        attr("name", "font-size", 100);
        texts.forEach((tx) => tx.setAttribute("font-weight", "600"));
        widths = texts.map((tx) => tx.getComputedTextLength() / 100 - 0.035);
      }

      const wordW = widths.reduce((a, b) => a + b, 0);
      const shakeT = seg(t, 0.86, 1.32);
      const shake = Math.sin(shakeT * Math.PI * 3) * (1 - shakeT) ** 2.4 * (t < 0.86 ? 0 : 1);
      const drift = 0.97 + 0.05 * easeOutCubic(clamp01(t / 4));
      const slide = easeInOutCubic(seg(t, 1, 1.5)) * (1 - easeInOutCubic(seg(lt, 0, 0.38)));
      const fontSize = (Math.min(W * (H > W ? 0.84 : 0.56), 1.3 * H) / (wordW + 0.94 + 0.17)) * drift;
      const gap = 0.17 * fontSize;
      const starW = lerp(Math.max(112, Math.min(360, 0.19 * W, 0.4 * H)) * drift, 0.94 * fontSize, slide);
      const sk = starW / 100;
      const sx = W / 2 - starW / 2 - (slide * (gap + wordW * fontSize)) / 2;
      const sy = H * (H > W ? 0.37 : 0.4) - 39.75 * sk;
      const cx = sx + 50 * sk;
      const cy = sy + 35.9 * sk;
      const rotPt = (px: number, py: number) =>
        `${(cx + 0.8688 * px + 0.4952 * py).toFixed(1)} ${(cy - 0.4952 * px + 0.8688 * py).toFixed(1)}`;
      const split = lerp(
        0.85 * diag,
        -(1.3 * diag),
        easeInOutQuad(seg(t, 0, 0.62)) * (bow ? 1 - easeInOutQuad(seg(lt, 0.12, 0.66)) : 1)
      );
      const j = shake * starW * 0.09;
      attr("upper", "d", `M${rotPt(split + j, 0.8)}L${rotPt(split + j + diag, -(1.6 * diag))}L${rotPt(4 * diag, -(1.6 * diag))}L${rotPt(4 * diag, 0.8)}Z`);
      attr("lower", "d", `M${rotPt(-split - j, -0.8)}L${rotPt(-split - j - diag, 1.6 * diag)}L${rotPt(-(4 * diag), 1.6 * diag)}L${rotPt(-(4 * diag), -0.8)}Z`);

      const joinT = seg(t, 0.4, 0.86);
      const joinOff = 0.52 * diag * (1 - joinT ** 2.3);
      const stretch = 1 + 1.6 * Math.sin(Math.PI * Math.min(1, joinT)) ** 2;
      const merged = t >= 0.86;
      for (const [key, path, dir] of [
        ["a", STAR_TOP, 1],
        ["b", STAR_BOT, -1],
      ] as const) {
        attr(
          key,
          "d",
          merged || joinT <= 0
            ? ""
            : mapPath(path, (px, py) => {
                const dx = (px - 50) * sk;
                const dy = (py - 35.9) * sk;
                const rx = (0.8688 * dx - 0.4952 * dy) * stretch + dir * joinOff;
                const ry = (0.4952 * dx + 0.8688 * dy) / Math.sqrt(stretch);
                return [cx + 0.8688 * rx + 0.4952 * ry, cy - 0.4952 * rx + 0.8688 * ry];
              })
        );
      }

      const lineIn = easeOutCubic(seg(t, 0.24, 0.5));
      const beam = (a: number, b: number) =>
        b > a ? `M${rotPt(a, 0)}L${rotPt(b, 0)}M${rotPt(-a, 0)}L${rotPt(-b, 0)}` : "";
      let dLine = "";
      if (merged) {
        if (t < 1.36) {
          const e = easeOutCubic(seg(t, 0.86, 1.36));
          dLine = beam(56 * sk + diag * e ** 1.6 * 0.95, 56 * sk + diag * e);
        } else if (!leaving && t > 2.3) {
          const p = ((t - 2.3) % 1.8) / 1.8;
          dLine = beam(58 * sk + diag * Math.max(0, 1.7 * p - 0.7), 58 * sk + diag * Math.min(1, 1.7 * p) * p);
        }
      } else {
        dLine = beam(0, Math.min(diag * lineIn, joinT > 0 ? joinOff : diag));
      }
      attr("line", "d", dLine);
      attr("line", "stroke-width", Math.max(1.5, 0.012 * starW));

      const closeK = bow ? 1 - easeInOutCubic(seg(lt, 0, 0.22)) : 1;
      const pop = 1 + 0.07 * Math.max(0, Math.sin(shakeT * Math.PI)) * (1 - shakeT);
      const zoomT = hasFt ? seg(lt, 0.5, 1.34) : 0;
      const zoom = Math.exp(Math.log((2.8 * diag) / (8 * sk)) * zoomT ** 1.9);
      const twist = -0.16 * zoomT ** 1.3;
      const tc = Math.cos(twist);
      const ts = Math.sin(twist);
      const hx = sx + 50 * sk;
      const hy = sy + 25 * sk;
      const starAt = (z: number, ex: number, ey: number) =>
        mapPath(STAR_PATH, (px, py) => {
          const dx = (px - 50) * sk * pop;
          const dy = (py - 35.9) * sk * pop;
          const rx = 0.8688 * dx - 0.4952 * dy;
          const ry = (0.4952 * dx + 0.8688 * dy) * closeK;
          const fx = cx + 0.8688 * rx + 0.4952 * ry - ex;
          const fy = cy - 0.4952 * rx + 0.8688 * ry - ey;
          return [ex + z * (fx * tc - fy * ts), ey + z * (fx * ts + fy * tc)];
        });

      const box = `M${-W} ${-H}H${2 * W}V${2 * H}H${-W}Z`;
      const showHole = merged && closeK > 0.004;
      attr("hole", "d", box + (showHole ? starAt(zoom, hx, hy) : ""));
      const halo = easeOutCubic(seg(lt, 0.2, 0.54));
      const layerZ = (k: number) =>
        1 / (1 / zoom + 0.055 * k * Math.sin(Math.PI * Math.min(1, zoomT + 0.12)) * halo);
      const midScale = halo * lerp(0.93, 1, zoomT);
      attr("mid", "d", hasFt && halo > 0 ? box + starAt(layerZ(1), hx, hy) : "");
      attr(
        "ice",
        "d",
        showHole
          ? hasFt && halo > 0
            ? box + starAt(layerZ(2) * midScale, lerp(cx, hx, halo), lerp(cy, hy, halo))
            : box
          : ""
      );

      const edgeX = sx + 1.03 * starW;
      const edgeY = sy + 39.75 * sk;
      attr("edge", "d", `M${edgeX + 0.25 * H} ${edgeY - H}L${2 * W} ${edgeY - H}V${edgeY + H}H${edgeX - 0.25 * H}Z`);
      attr("name", "font-size", fontSize.toFixed(2));
      let curX = sx + starW + gap;
      texts.forEach((tx, idx) => {
        const delay = (STAR_LETTERS.length - 1 - idx) * 0.055;
        const a = easeOutExpo(seg(t, 1.04 + delay, 1.74 + delay)) * (1 - easeInOutCubic(seg(lt, 0.02 * idx, 0.26 + 0.02 * idx)));
        const wt = easeInOutCubic(seg(t, 1.1 + delay, 1.75 + delay)) * (leaving ? a : 1);
        tx.setAttribute("x", (curX + (widths[idx] * fontSize) / 2 - (1 - a) * (curX - sx - 0.25 * starW)).toFixed(2));
        tx.setAttribute("y", (edgeY + 0.37 * fontSize).toFixed(2));
        tx.setAttribute("font-weight", lerp(100, 600, wt).toFixed(0));
        tx.setAttribute("opacity", a < 0.004 ? "0" : "1");
        curX += widths[idx] * fontSize;
      });
    };

    tick(now0);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  if (!isIntroActive(phase)) return null;

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="intro_svg_root"
    >
      <clipPath id={clipId}>
        <path data-p="hole" clipRule="evenodd" />
      </clipPath>
      <clipPath id={`${clipId}n`}>
        <path data-p="edge" />
      </clipPath>
      <path data-p="ice" fill={ICE} fillRule="evenodd" />
      <path data-p="mid" fill="#5b7186" fillRule="evenodd" />
      <g clipPath={`url(#${clipId})`}>
        <path data-p="upper" fill="#121317" />
        <path data-p="lower" fill="#08080a" />
        <path data-p="line" stroke={ICE} fill="none" />
        <g clipPath={`url(#${clipId}n)`}>
          <g data-p="name" fill="#f4f4f5" textAnchor="middle" letterSpacing="-0.035em">
            {STAR_LETTERS.map((ch, i) => (
              <text key={i} opacity="0">
                {ch}
              </text>
            ))}
          </g>
        </g>
      </g>
      <path data-p="a" fill={ICE} />
      <path data-p="b" fill={ICE} />
    </svg>
  );
}

const INTRO_TAB_KEY = "playup_site_intro_shown";

function isEmbeddedInIframe() {
  try {
    return window.self !== window.top;
  } catch (_) {
    return true;
  }
}

function shouldPlayIntroOncePerTab() {
  if (typeof window === "undefined") return false;
  if (!getLiquidGlassEnabled()) return false;
  if (isEmbeddedInIframe()) return false;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    return sessionStorage.getItem(INTRO_TAB_KEY) !== "1";
  } catch (_) {
    return true;
  }
}

export default function SiteIntro() {
  const [variant] = useState<"type" | "star">(() =>
    Math.random() < 0.5 ? "type" : "star"
  );
  const [phase, setPhase] = useState<IntroPhase>(() =>
    shouldPlayIntroOncePerTab() ? "playing" : "done"
  );

  useLayoutEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (phase === "playing") {
      document.documentElement.classList.add("intro-pending");
    } else {
      document.documentElement.classList.remove("intro-pending");
    }
    return () => {
      document.documentElement.classList.remove("intro-pending");
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return undefined;
    try {
      sessionStorage.setItem(INTRO_TAB_KEY, "1");
    } catch (_) {}
    const leaveTimer = window.setTimeout(() => {
      setPhase("leaving");
    }, 2000);
    return () => window.clearTimeout(leaveTimer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return undefined;
    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 1450);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (!isIntroActive(phase)) return null;

  return (
    <div
      className={`site-intro-overlay${phase === "playing" ? " is-playing" : ""}`}
      aria-hidden="true"
    >
      {variant === "type" ? (
        <TypeIntro phase={phase} footage />
      ) : (
        <StarIntro phase={phase} footage />
      )}
    </div>
  );
}
