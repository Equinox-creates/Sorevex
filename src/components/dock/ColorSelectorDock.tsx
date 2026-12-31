import React, { useEffect, useRef, useState } from 'react';
import { hexToHsv, hsvToHex, hsvToRgb, isValidHex, normalizeHex } from '../../utils/color';

interface ColorSelectorDockProps {
  fgColor: string;
  bgColor: string;
  recentColors: string[];
  canvasWidth: number;
  canvasHeight: number;
  overviewCanvasUrl: string;
  zoom: number;
  pan: { x: number; y: number };
  onChangePan: (next: { x: number; y: number }) => void;
  onChangeFg: (hex: string) => void;
  onSwapColors: () => void;
}

const WHEEL_SIZE = 192;
const CX = WHEEL_SIZE / 2;
const CY = WHEEL_SIZE / 2;
const OUTER_R = WHEEL_SIZE / 2 - 4;
const INNER_R = OUTER_R - 18;
const TRI_R = INNER_R - 2;

function getTriangleVertices(hueDeg: number): [
  { x: number; y: number },
  { x: number; y: number },
  { x: number; y: number },
] {
  // Hue vertex at angle hueDeg, White at +120°, Black at +240°
  const a0 = (hueDeg * Math.PI) / 180;
  const a1 = ((hueDeg + 120) * Math.PI) / 180;
  const a2 = ((hueDeg + 240) * Math.PI) / 180;
  return [
    { x: CX + Math.cos(a0) * TRI_R, y: CY + Math.sin(a0) * TRI_R }, // pure hue (S=100, V=100)
    { x: CX + Math.cos(a1) * TRI_R, y: CY + Math.sin(a1) * TRI_R }, // white (S=0, V=100)
    { x: CX + Math.cos(a2) * TRI_R, y: CY + Math.sin(a2) * TRI_R }, // black (V=0)
  ];
}

function barycentric(
  px: number,
  py: number,
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): { u: number; v: number; w: number } {
  const denom = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  const u = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) / denom;
  const v = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) / denom;
  const w = 1 - u - v;
  return { u, v, w };
}

export function ColorSelectorDock({
  fgColor,
  bgColor,
  recentColors,
  canvasWidth,
  canvasHeight,
  overviewCanvasUrl,
  zoom,
  pan,
  onChangePan,
  onChangeFg,
  onSwapColors,
}: ColorSelectorDockProps) {
  const [tab, setTab] = useState<'selector' | 'overview'>('selector');
  const [hsv, setHsv] = useState(() => hexToHsv(fgColor));
  const [hexDraft, setHexDraft] = useState(fgColor);
  const dragMode = useRef<'ring' | 'triangle' | null>(null);
  const wheelRef = useRef<HTMLCanvasElement | null>(null);
  const triCacheRef = useRef<{ hue: number; canvas: HTMLCanvasElement } | null>(null);
  const overviewDraggingRef = useRef(false);

  useEffect(() => {
    setHexDraft(fgColor);
    const next = hexToHsv(fgColor);
    setHsv((prev) => ({
      h: next.s === 0 ? prev.h : next.h,
      s: next.s,
      v: next.v,
    }));
  }, [fgColor]);

  // Draw crisp HSV hue ring + pixel-accurate rotating inner SV triangle
  useEffect(() => {
    if (tab !== 'selector') return;
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = WHEEL_SIZE * dpr;
    canvas.height = WHEEL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

    // 1. Hue Ring
    for (let deg = 0; deg < 360; deg++) {
      const a0 = ((deg - 1) * Math.PI) / 180;
      const a1 = ((deg + 1.2) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(CX, CY, (OUTER_R + INNER_R) / 2, a0, a1);
      ctx.lineWidth = OUTER_R - INNER_R;
      ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(CX, CY, OUTER_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CX, CY, INNER_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 2. Rotating Inner SV Triangle cached per hue degree for smooth 60fps dragging
    const [pHue, pWhite, pBlack] = getTriangleVertices(hsv.h);
    let triCanvas: HTMLCanvasElement;
    if (triCacheRef.current && triCacheRef.current.hue === hsv.h) {
      triCanvas = triCacheRef.current.canvas;
    } else {
      triCanvas = document.createElement('canvas');
      triCanvas.width = WHEEL_SIZE;
      triCanvas.height = WHEEL_SIZE;
      const tCtx = triCanvas.getContext('2d')!;
      const img = tCtx.createImageData(WHEEL_SIZE, WHEEL_SIZE);
      const data = img.data;
      const pureRgb = hsvToRgb({ h: hsv.h, s: 100, v: 100 });

      const minX = Math.max(0, Math.floor(Math.min(pHue.x, pWhite.x, pBlack.x)) - 1);
      const maxX = Math.min(WHEEL_SIZE - 1, Math.ceil(Math.max(pHue.x, pWhite.x, pBlack.x)) + 1);
      const minY = Math.max(0, Math.floor(Math.min(pHue.y, pWhite.y, pBlack.y)) - 1);
      const maxY = Math.min(WHEEL_SIZE - 1, Math.ceil(Math.max(pHue.y, pWhite.y, pBlack.y)) + 1);

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const { u, v, w } = barycentric(x, y, pHue, pWhite, pBlack);
          if (u >= -0.01 && v >= -0.01 && w >= -0.01) {
            const uc = Math.max(0, u);
            const vc = Math.max(0, v);
            const sum = uc + vc + Math.max(0, w);
            const rn = (uc * pureRgb.r + vc * 255) / sum;
            const gn = (uc * pureRgb.g + vc * 255) / sum;
            const bn = (uc * pureRgb.b + vc * 255) / sum;
            const idx = (y * WHEEL_SIZE + x) * 4;
            data[idx] = Math.round(rn);
            data[idx + 1] = Math.round(gn);
            data[idx + 2] = Math.round(bn);
            data[idx + 3] = 255;
          }
        }
      }
      tCtx.putImageData(img, 0, 0);
      triCacheRef.current = { hue: hsv.h, canvas: triCanvas };
    }

    // Clip cleanly to antialiased triangle path
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pHue.x, pHue.y);
    ctx.lineTo(pWhite.x, pWhite.y);
    ctx.lineTo(pBlack.x, pBlack.y);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(triCanvas, 0, 0);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(pHue.x, pHue.y);
    ctx.lineTo(pWhite.x, pWhite.y);
    ctx.lineTo(pBlack.x, pBlack.y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3. Hue indicator line across ring
    const hRad = (hsv.h * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(hRad) * INNER_R, CY + Math.sin(hRad) * INNER_R);
    ctx.lineTo(CX + Math.cos(hRad) * OUTER_R, CY + Math.sin(hRad) * OUTER_R);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 4. Current SV marker dot inside triangle
    const val = hsv.v / 100;
    const sat = hsv.s / 100;
    const u = val * sat;
    const v = val * (1 - sat);
    const w = 1 - val;
    const mx = u * pHue.x + v * pWhite.x + w * pBlack.x;
    const my = u * pHue.y + v * pWhite.y + w * pBlack.y;

    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.strokeStyle = hsv.v > 65 && hsv.s < 35 ? '#111418' : '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, 6.2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }, [hsv, tab]);

  const applyPointer = (clientX: number, clientY: number, forceMode?: 'ring' | 'triangle') => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * WHEEL_SIZE;
    const y = ((clientY - rect.top) / rect.height) * WHEEL_SIZE;
    const dx = x - CX;
    const dy = y - CY;
    const dist = Math.hypot(dx, dy);

    let mode = forceMode || dragMode.current;
    if (!mode) {
      mode = dist >= INNER_R - 4 && dist <= OUTER_R + 6 ? 'ring' : 'triangle';
      dragMode.current = mode;
    }

    if (mode === 'ring') {
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const next = { ...hsv, h: Math.round(deg) % 360 };
      setHsv(next);
      onChangeFg(hsvToHex(next));
    } else {
      const [pHue, pWhite, pBlack] = getTriangleVertices(hsv.h);
      let { u, v, w } = barycentric(x, y, pHue, pWhite, pBlack);
      u = Math.max(0, u);
      v = Math.max(0, v);
      w = Math.max(0, w);
      const sum = Math.max(0.0001, u + v + w);
      u /= sum;
      v /= sum;
      w /= sum;
      const val = Math.max(0, Math.min(1, u + v));
      const sat = val > 0.001 ? Math.max(0, Math.min(1, u / val)) : 0;
      const next = {
        h: hsv.h,
        s: Math.round(sat * 100),
        v: Math.round(val * 100),
      };
      setHsv(next);
      onChangeFg(hsvToHex(next));
    }
  };

  const handleOverviewPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const targetPanX = -(fx - 0.5) * canvasWidth * zoom;
    const targetPanY = -(fy - 0.5) * canvasHeight * zoom;
    onChangePan({ x: Math.round(targetPanX), y: Math.round(targetPanY) });
  };

  const shadeStops = [12, 24, 38, 52, 66, 80, 92, 100].map((v) =>
    hsvToHex({ h: hsv.h, s: hsv.s, v })
  );

  return (
    <section className="flex shrink-0 flex-col border-b border-[#1b1e21] bg-[#2a2e32]">
      {/* Dock title bar */}
      <div className="flex h-[22px] items-center justify-between border-b border-[#1d2023] bg-[#31363b] px-2 text-[10.5px] font-semibold text-[#dce2e8]">
        <span>{tab === 'selector' ? 'Advanced Color Selector' : 'Overview'}</span>
        <span className="font-mono text-[9.5px] font-normal uppercase text-[#8f979f]">
          {fgColor}
        </span>
      </div>

      <div className="min-h-[214px] p-2">
        {tab === 'selector' ? (
          <div className="flex flex-col items-center gap-1.5">
            <canvas
              ref={wheelRef}
              style={{ width: WHEEL_SIZE, height: WHEEL_SIZE }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                applyPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!dragMode.current) return;
                applyPointer(e.clientX, e.clientY, dragMode.current);
              }}
              onPointerUp={() => {
                dragMode.current = null;
              }}
              onPointerCancel={() => {
                dragMode.current = null;
              }}
              className="cursor-crosshair touch-none select-none"
              aria-label="HSV Color Triangle Selector"
            />

            {/* Shade strip (classic Krita minimal shade selector row) */}
            <div className="flex h-[14px] w-full overflow-hidden rounded-[2px] border border-[#1a1d20]">
              {shadeStops.map((c, idx) => (
                <button
                  key={`${c}-${idx}`}
                  type="button"
                  onClick={() => onChangeFg(c)}
                  title={c.toUpperCase()}
                  className="h-full flex-1 transition-transform hover:scale-y-125"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            {/* Compact Hex + Recent History row */}
            <div className="flex w-full items-center gap-1.5">
              <button
                type="button"
                onClick={onSwapColors}
                title="Swap FG/BG"
                className="flex h-[22px] w-10 shrink-0 overflow-hidden rounded-[2px] border border-[#181b1e]"
              >
                <span className="h-full flex-1" style={{ backgroundColor: fgColor }} />
                <span className="h-full w-3.5 border-l border-[#181b1e]" style={{ backgroundColor: bgColor }} />
              </button>
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => {
                  setHexDraft(e.target.value);
                  if (isValidHex(e.target.value)) {
                    onChangeFg(normalizeHex(e.target.value));
                  }
                }}
                onBlur={() => setHexDraft(fgColor)}
                aria-label="Hex color"
                className="h-[22px] w-[72px] rounded-[2px] border border-[#1d2023] bg-[#202326] px-1.5 font-mono text-[10.5px] uppercase tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              />
              <div className="flex min-w-0 flex-1 items-center gap-[2px]">
                {recentColors.slice(0, 6).map((c, i) => (
                  <button
                    key={`${c}-${i}`}
                    type="button"
                    onClick={() => onChangeFg(c)}
                    title={c.toUpperCase()}
                    className="h-[18px] flex-1 rounded-[1px] border border-[#181a1c]"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-[230px] flex-col items-center justify-center gap-2">
            <div
              onPointerDown={(e) => {
                overviewDraggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                handleOverviewPointer(e);
              }}
              onPointerMove={(e) => {
                if (!overviewDraggingRef.current) return;
                handleOverviewPointer(e);
              }}
              onPointerUp={() => {
                overviewDraggingRef.current = false;
              }}
              className="canvas-checkerboard-sm relative flex max-h-[195px] w-full cursor-move items-center justify-center overflow-hidden border border-[#1d2023]"
              style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
            >
              {overviewCanvasUrl && (
                <img
                  src={overviewCanvasUrl}
                  alt="Canvas Overview"
                  draggable={false}
                  className="pixelated pointer-events-none h-full w-full object-contain"
                />
              )}
              <div
                className="pointer-events-none absolute border border-[#3daee9] bg-[#3daee9]/10"
                style={{
                  width: `${Math.min(100, Math.max(12, 100 / Math.max(0.5, zoom * 1.4)))}%`,
                  height: `${Math.min(100, Math.max(12, 100 / Math.max(0.5, zoom * 1.4)))}%`,
                  left: `${Math.max(0, Math.min(88, 50 - (pan.x / Math.max(1, canvasWidth * zoom)) * 100 - 50 / Math.max(0.5, zoom * 1.4)))}%`,
                  top: `${Math.max(0, Math.min(88, 50 - (pan.y / Math.max(1, canvasHeight * zoom)) * 100 - 50 / Math.max(0.5, zoom * 1.4)))}%`,
                }}
              />
            </div>
            <div className="font-mono text-[10px] tabular-nums text-[#9da5ad]">
              {Math.round(zoom * 100)}% · Click or drag to navigate
            </div>
          </div>
        )}
      </div>

      {/* Qt-style bottom dock tabs */}
      <div className="flex h-[22px] border-t border-[#1d2023] bg-[#232629] text-[10.5px]">
        <button
          type="button"
          onClick={() => setTab('selector')}
          className={`flex-1 border-r border-[#1d2023] transition-colors ${
            tab === 'selector'
              ? 'border-t-2 border-t-[#3daee9] bg-[#31363b] font-semibold text-[#eff0f1]'
              : 'text-[#9aa2aa] hover:bg-[#2a2e32] hover:text-[#dfe3e7]'
          }`}
        >
          Advanced Color Selector
        </button>
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`w-[86px] transition-colors ${
            tab === 'overview'
              ? 'border-t-2 border-t-[#3daee9] bg-[#31363b] font-semibold text-[#eff0f1]'
              : 'text-[#9aa2aa] hover:bg-[#2a2e32] hover:text-[#dfe3e7]'
          }`}
        >
          Overview
        </button>
      </div>
    </section>
  );
}
