import { BrushPreset, DitherPatternId, MirrorMode } from '../types/studio';
import { hexToRgb } from './color';

/**
 * World-space ordered dither & pattern bitmasks modeled after
 * Krita's upstream krita/data/patterns/DITH_*.pat & Cross01.pat library.
 */
const DITHER_MASKS: Record<DitherPatternId, number[][]> = {
  // DITH_0202_GEN_.pat (25% sparse)
  'dith-25': [
    [1, 0],
    [0, 0],
  ],
  // DITH_0202_CLUS.pat (50% checkerboard)
  'dith-50': [
    [1, 0],
    [0, 1],
  ],
  // 75% inverse sparse
  'dith-75': [
    [1, 1],
    [1, 0],
  ],
  // DITH_0202_HORZ.pat (horizontal scanlines)
  'dith-horz': [
    [1, 1],
    [0, 0],
  ],
  // DITH_0202_VERT.pat (vertical stripes)
  'dith-vert': [
    [1, 0],
    [1, 0],
  ],
  // DITH_0404_ALT_.pat (4x4 alternating Bayer threshold)
  'dith-bayer4': [
    [1, 0, 1, 0],
    [0, 0, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 0, 0],
  ],
  // DITH_0404_DIAG.pat (diagonal hatching)
  'dith-diag': [
    [1, 0, 0, 1],
    [0, 0, 1, 0],
    [0, 1, 0, 0],
    [1, 0, 0, 1],
  ],
  // DITH_0404_CLUS.pat (4x4 clustered dot)
  'dith-cluster': [
    [0, 1, 1, 0],
    [1, 1, 1, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 1],
  ],
  // Cross01.pat (crisp crosshatch)
  'pat-cross': [
    [0, 1, 0, 0],
    [1, 1, 1, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 0],
  ],
  // DITH_0808_CIRC.pat (8x8 circle halftone)
  'pat-dots': [
    [0, 0, 1, 1, 1, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 1, 1],
    [1, 1, 0, 0, 0, 0, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
  ],
  // DITH_0808_DIAM.pat (8x8 diamond tile)
  'pat-diamond': [
    [0, 0, 0, 1, 0, 0, 0, 0],
    [0, 0, 1, 0, 1, 0, 0, 0],
    [0, 1, 0, 0, 0, 1, 0, 0],
    [1, 0, 0, 0, 0, 0, 1, 0],
    [0, 1, 0, 0, 0, 1, 0, 0],
    [0, 0, 1, 0, 1, 0, 0, 0],
    [0, 0, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

function matchesDither(patternId: DitherPatternId | undefined, worldX: number, worldY: number): boolean {
  if (!patternId) return true;
  const mask = DITHER_MASKS[patternId];
  if (!mask) return true;
  const h = mask.length;
  const w = mask[0].length;
  const my = ((worldY % h) + h) % h;
  const mx = ((worldX % w) + w) % w;
  return mask[my][mx] === 1;
}

export interface SymmetryPoint {
  x: number;
  y: number;
  angleOffset: number;
}

export function getSymmetryPoints(
  x: number,
  y: number,
  width: number,
  height: number,
  mode: MirrorMode,
  radialAxes: number
): SymmetryPoint[] {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const cx = width / 2;
  const cy = height / 2;

  if (mode === 'none') {
    return [{ x: ix, y: iy, angleOffset: 0 }];
  }
  if (mode === 'horizontal') {
    return [
      { x: ix, y: iy, angleOffset: 0 },
      { x: width - 1 - ix, y: iy, angleOffset: 0 },
    ];
  }
  if (mode === 'vertical') {
    return [
      { x: ix, y: iy, angleOffset: 0 },
      { x: ix, y: height - 1 - iy, angleOffset: 0 },
    ];
  }
  if (mode === 'both') {
    return [
      { x: ix, y: iy, angleOffset: 0 },
      { x: width - 1 - ix, y: iy, angleOffset: 0 },
      { x: ix, y: height - 1 - iy, angleOffset: 0 },
      { x: width - 1 - ix, y: height - 1 - iy, angleOffset: 0 },
    ];
  }

  const axes = Math.max(3, Math.min(16, radialAxes));
  const dx = ix + 0.5 - cx;
  const dy = iy + 0.5 - cy;
  const pts: SymmetryPoint[] = [];
  for (let i = 0; i < axes; i++) {
    const theta = (i * Math.PI * 2) / axes;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    pts.push({
      x: Math.floor(cx + dx * cos - dy * sin),
      y: Math.floor(cy + dx * sin + dy * cos),
      angleOffset: theta,
    });
  }
  return pts;
}

/**
 * Generates integer pixel offsets (dx, dy) relative to the brush center
 * for each crisp aliased pixel tip.
 */
export function getBrushTipOffsets(tip: BrushPreset['tip'], size: number): Array<[number, number]> {
  const s = Math.max(1, Math.round(size));
  if (s === 1) return [[0, 0]];

  const offsets: Array<[number, number]> = [];
  const start = -Math.floor((s - 1) / 2);
  const end = start + s - 1;
  const center = (start + end) / 2;
  const radius = s / 2;

  if (tip === 'pixel-iso') {
    const h = Math.max(1, Math.round(s * 0.5));
    const ys = -Math.floor((h - 1) / 2);
    for (let dy = ys; dy < ys + h; dy++) {
      for (let dx = start; dx <= end; dx++) {
        offsets.push([dx, dy]);
      }
    }
    return offsets;
  }

  if (tip === 'pixel-cross') {
    const arm = Math.max(1, Math.floor(s / 3));
    for (let dy = start; dy <= end; dy++) {
      for (let dx = start; dx <= end; dx++) {
        if (Math.abs(dx - center) < arm || Math.abs(dy - center) < arm) {
          offsets.push([dx, dy]);
        }
      }
    }
    return offsets;
  }

  if (tip === 'pixel-diamond') {
    const maxManh = s / 2;
    for (let dy = start; dy <= end; dy++) {
      for (let dx = start; dx <= end; dx++) {
        if (Math.abs(dx - center) + Math.abs(dy - center) <= maxManh) {
          offsets.push([dx, dy]);
        }
      }
    }
    return offsets;
  }

  if (tip === 'pixel-round') {
    const rSq = (radius - 0.15) * (radius - 0.15);
    for (let dy = start; dy <= end; dy++) {
      for (let dx = start; dx <= end; dx++) {
        const ddx = dx - center;
        const ddy = dy - center;
        if (ddx * ddx + ddy * ddy <= rSq) {
          offsets.push([dx, dy]);
        }
      }
    }
    return offsets.length ? offsets : [[0, 0]];
  }

  // pixel-square, pixel-dither, pixel-pattern, pixel-spray, pixel-shade
  for (let dy = start; dy <= end; dy++) {
    for (let dx = start; dx <= end; dx++) {
      offsets.push([dx, dy]);
    }
  }
  return offsets;
}

/** Integer Bresenham line points between two pixel coordinates */
export function bresenhamLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  let cx = Math.floor(x0);
  let cy = Math.floor(y0);
  const tx = Math.floor(x1);
  const ty = Math.floor(y1);

  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;

  while (true) {
    pts.push([cx, cy]);
    if (cx === tx && cy === ty) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return pts;
}

/** Pixel-perfect shading pass: shifts existing non-transparent pixel luminance cleanly */
function applyShadePixel(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  mode: 'darken' | 'lighten',
  strength: number
): void {
  if (px < 0 || py < 0 || px >= ctx.canvas.width || py >= ctx.canvas.height) return;
  const img = ctx.getImageData(px, py, 1, 1);
  const d = img.data;
  if (d[3] === 0) return;
  const delta = Math.max(8, Math.round(strength * 34));
  if (mode === 'darken') {
    d[0] = Math.max(0, d[0] - delta);
    d[1] = Math.max(0, d[1] - delta);
    d[2] = Math.max(0, d[2] - delta);
  } else {
    d[0] = Math.min(255, d[0] + delta);
    d[1] = Math.min(255, d[1] + delta);
    d[2] = Math.min(255, d[2] + delta);
  }
  ctx.putImageData(img, px, py);
}

/** Draws a single crisp zero-AA pixel brush dab anchored to integer coordinates */
export function drawBrushDab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  preset: BrushPreset,
  color: string,
  size: number,
  flow: number,
  _pressure: number,
  alphaLock: boolean,
  isEraserTool: boolean,
  _angleOffset = 0,
  shadedSet?: Set<string>
): void {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const isErase = isEraserTool || !!preset.isEraser;
  const offsets = getBrushTipOffsets(preset.tip, size);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (preset.tip === 'pixel-shade' && preset.shadeMode && !isErase) {
    for (const [ox, oy] of offsets) {
      const px = cx + ox;
      const py = cy + oy;
      const key = `${px},${py}`;
      if (shadedSet) {
        if (shadedSet.has(key)) continue;
        shadedSet.add(key);
      }
      applyShadePixel(ctx, px, py, preset.shadeMode, Math.max(0.25, flow));
    }
    ctx.restore();
    return;
  }

  if (isErase) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000000';
  } else {
    ctx.globalCompositeOperation = alphaLock ? 'source-atop' : 'source-over';
    ctx.globalAlpha = Math.max(0.05, Math.min(1, flow));
    const { r, g, b } = hexToRgb(color);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
  }

  if (preset.tip === 'pixel-spray') {
    const s = Math.max(1, Math.round(size));
    const half = s / 2;
    const density = Math.max(1, Math.round(s * s * Math.min(0.25, Math.max(0.04, flow * 0.22))));
    for (let i = 0; i < density; i++) {
      const a = Math.random() * Math.PI * 2;
      const rDist = Math.sqrt(Math.random()) * half;
      const px = Math.floor(cx + Math.cos(a) * rDist);
      const py = Math.floor(cy + Math.sin(a) * rDist);
      ctx.fillRect(px, py, 1, 1);
    }
    ctx.restore();
    return;
  }

  const useDither = preset.tip === 'pixel-dither' || preset.tip === 'pixel-pattern' || !!preset.ditherPattern;
  for (const [ox, oy] of offsets) {
    const px = cx + ox;
    const py = cy + oy;
    if (useDither && !matchesDither(preset.ditherPattern, px, py)) continue;
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.restore();
}

/** Rasterizes a continuous gap-free Bresenham pixel stroke between two points */
export function drawStrokeSegment(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number; pressure: number },
  to: { x: number; y: number; pressure: number },
  preset: BrushPreset,
  color: string,
  size: number,
  flow: number,
  canvasWidth: number,
  canvasHeight: number,
  mirrorMode: MirrorMode,
  radialAxes: number,
  alphaLock: boolean,
  isEraserTool: boolean,
  shadedSet?: Set<string>
): void {
  const linePts = bresenhamLine(from.x, from.y, to.x, to.y);
  // Skip index 0 when segment continues from last point to avoid double-drawing
  const startIdx = linePts.length > 1 ? 1 : 0;
  for (let i = startIdx; i < linePts.length; i++) {
    const [ix, iy] = linePts[i];
    const pts = getSymmetryPoints(ix, iy, canvasWidth, canvasHeight, mirrorMode, radialAxes);
    for (const p of pts) {
      drawBrushDab(
        ctx,
        p.x,
        p.y,
        preset,
        color,
        size,
        flow,
        to.pressure,
        alphaLock,
        isEraserTool,
        p.angleOffset,
        shadedSet
      );
    }
  }
}

/** Crisp integer pixel-perfect L-corner filter for 1px freehand outlines */
export function filterPixelPerfectPoints(
  points: Array<{ x: number; y: number }>
): Array<{ x: number; y: number }> {
  if (points.length <= 2) return points;
  const out: Array<{ x: number; y: number }> = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = out[out.length - 1];
    const cur = points[i];
    const next = points[i + 1];
    if (cur.x === prev.x && cur.y === prev.y) continue;
    const isLCorner =
      (prev.x === cur.x || prev.y === cur.y) &&
      (cur.x === next.x || cur.y === next.y) &&
      prev.x !== next.x &&
      prev.y !== next.y;
    if (isLCorner) continue;
    out.push(cur);
  }
  const last = points[points.length - 1];
  if (out[out.length - 1].x !== last.x || out[out.length - 1].y !== last.y) {
    out.push(last);
  }
  return out;
}

/** Crisp integer pixel shape rasterizers (Line, Rect, Ellipse) */
export function drawPixelLineOnCtx(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  preset: BrushPreset,
  color: string,
  size: number,
  flow: number,
  alphaLock: boolean
): void {
  const pts = bresenhamLine(x0, y0, x1, y1);
  for (const [px, py] of pts) {
    drawBrushDab(ctx, px, py, preset, color, size, flow, 1, alphaLock, false);
  }
}

export function drawPixelRectOnCtx(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  preset: BrushPreset,
  color: string,
  size: number,
  flow: number,
  alphaLock: boolean
): void {
  const left = Math.floor(Math.min(x0, x1));
  const right = Math.floor(Math.max(x0, x1));
  const top = Math.floor(Math.min(y0, y1));
  const bottom = Math.floor(Math.max(y0, y1));
  drawPixelLineOnCtx(ctx, left, top, right, top, preset, color, size, flow, alphaLock);
  drawPixelLineOnCtx(ctx, right, top, right, bottom, preset, color, size, flow, alphaLock);
  drawPixelLineOnCtx(ctx, right, bottom, left, bottom, preset, color, size, flow, alphaLock);
  drawPixelLineOnCtx(ctx, left, bottom, left, top, preset, color, size, flow, alphaLock);
}

export function drawPixelEllipseOnCtx(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  preset: BrushPreset,
  color: string,
  size: number,
  flow: number,
  alphaLock: boolean
): void {
  let xa = Math.floor(Math.min(x0, x1));
  let xb = Math.floor(Math.max(x0, x1));
  let ya = Math.floor(Math.min(y0, y1));
  let yb = Math.floor(Math.max(y0, y1));

  let a = Math.abs(xb - xa);
  let b = Math.abs(yb - ya);
  let b1 = b & 1;
  let dx = 4 * (1 - a) * b * b;
  let dy = 4 * (b1 + 1) * a * a;
  let err = dx + dy + b1 * a * a;
  let e2 = 0;

  ya += Math.floor((b + 1) / 2);
  yb = ya - b1;
  a *= 8 * a;
  b1 = 8 * b * b;

  const plot = (px: number, py: number) =>
    drawBrushDab(ctx, px, py, preset, color, size, flow, 1, alphaLock, false);

  do {
    plot(xb, ya);
    plot(xa, ya);
    plot(xa, yb);
    plot(xb, yb);
    e2 = 2 * err;
    if (e2 <= dy) {
      ya++;
      yb--;
      err += dy += a;
    }
    if (e2 >= dx || 2 * err > dy) {
      xa++;
      xb--;
      err += dx += b1;
    }
  } while (xa <= xb);

  while (ya - yb < b) {
    plot(xa - 1, ya);
    plot(xb + 1, ya++);
    plot(xa - 1, yb);
    plot(xb + 1, yb--);
  }
}

export function applySmudgeSegment(
  ctx: CanvasRenderingContext2D,
  sampleCanvas: HTMLCanvasElement,
  from: { x: number; y: number; pressure: number },
  to: { x: number; y: number; pressure: number },
  size: number,
  strength: number,
  canvasWidth: number,
  canvasHeight: number,
  mirrorMode: MirrorMode,
  radialAxes: number,
  alphaLock: boolean
): void {
  // Pixel-crisp smudge shifts integer pixel blocks without blurring
  const s = Math.max(1, Math.round(size));
  const linePts = bresenhamLine(from.x, from.y, to.x, to.y);
  const sCtx = sampleCanvas.getContext('2d')!;
  const half = Math.floor(s / 2);

  for (let i = 1; i < linePts.length; i++) {
    const [sx, sy] = linePts[i - 1];
    const [tx, ty] = linePts[i];
    const ptsFrom = getSymmetryPoints(sx, sy, canvasWidth, canvasHeight, mirrorMode, radialAxes);
    const ptsTo = getSymmetryPoints(tx, ty, canvasWidth, canvasHeight, mirrorMode, radialAxes);

    for (let k = 0; k < ptsTo.length; k++) {
      const pf = ptsFrom[k];
      const pt = ptsTo[k];
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = alphaLock ? 'source-atop' : 'source-over';
      ctx.globalAlpha = Math.max(0.35, Math.min(1, strength));
      ctx.drawImage(sampleCanvas, pf.x - half, pf.y - half, s, s, pt.x - half, pt.y - half, s, s);
      ctx.restore();

      sCtx.save();
      sCtx.imageSmoothingEnabled = false;
      sCtx.globalCompositeOperation = alphaLock ? 'source-atop' : 'source-over';
      sCtx.drawImage(ctx.canvas, pt.x - half, pt.y - half, s, s, pt.x - half, pt.y - half, s, s);
      sCtx.restore();
    }
  }
}

export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  hexColor: string,
  opacity: number,
  tolerance = 0
): void {
  const { width, height } = ctx.canvas;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const startIdx = (sy * width + sx) * 4;
  const tr = data[startIdx];
  const tg = data[startIdx + 1];
  const tb = data[startIdx + 2];
  const ta = data[startIdx + 3];

  const fill = hexToRgb(hexColor);
  const fa = Math.round(Math.max(0, Math.min(1, opacity)) * 255);

  if (
    Math.abs(tr - fill.r) <= 0 &&
    Math.abs(tg - fill.g) <= 0 &&
    Math.abs(tb - fill.b) <= 0 &&
    Math.abs(ta - fa) <= 0
  ) {
    return;
  }

  const tolSq = tolerance * tolerance * 4;
  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];

  const matches = (idx: number) => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    const da = data[idx + 3] - ta;
    return dr * dr + dg * dg + db * db + da * da <= tolSq;
  };

  while (stack.length > 0) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    let pos = y * width + x;

    while (x >= 0 && !visited[pos] && matches(pos * 4)) {
      x--;
      pos--;
    }
    x++;
    pos++;

    let spanUp = false;
    let spanDown = false;

    while (x < width && !visited[pos] && matches(pos * 4)) {
      visited[pos] = 1;
      const p4 = pos * 4;
      if (fa === 255) {
        data[p4] = fill.r;
        data[p4 + 1] = fill.g;
        data[p4 + 2] = fill.b;
        data[p4 + 3] = 255;
      } else {
        const srcA = fa / 255;
        const dstA = data[p4 + 3] / 255;
        const outA = srcA + dstA * (1 - srcA);
        if (outA > 0) {
          data[p4] = Math.round((fill.r * srcA + data[p4] * dstA * (1 - srcA)) / outA);
          data[p4 + 1] = Math.round((fill.g * srcA + data[p4 + 1] * dstA * (1 - srcA)) / outA);
          data[p4 + 2] = Math.round((fill.b * srcA + data[p4 + 2] * dstA * (1 - srcA)) / outA);
          data[p4 + 3] = Math.round(outA * 255);
        }
      }

      if (y > 0) {
        const upPos = pos - width;
        const upMatch = !visited[upPos] && matches(upPos * 4);
        if (!spanUp && upMatch) {
          stack.push(x, y - 1);
          spanUp = true;
        } else if (spanUp && !upMatch) {
          spanUp = false;
        }
      }
      if (y < height - 1) {
        const downPos = pos + width;
        const downMatch = !visited[downPos] && matches(downPos * 4);
        if (!spanDown && downMatch) {
          stack.push(x, y + 1);
          spanDown = true;
        } else if (spanDown && !downMatch) {
          spanDown = false;
        }
      }

      x++;
      pos++;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function createLayerThumbnail(canvas: HTMLCanvasElement, size = 44): string {
  const thumb = document.createElement('canvas');
  const ratio = canvas.width / Math.max(1, canvas.height);
  if (ratio >= 1) {
    thumb.width = size;
    thumb.height = Math.max(1, Math.round(size / ratio));
  } else {
    thumb.height = size;
    thumb.width = Math.max(1, Math.round(size * ratio));
  }
  const ctx = thumb.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL('image/png');
}

const brushPreviewCache = new Map<string, string>();

/** Renders a razor-sharp magnified pixel-art preview swatch for each preset tile */
export function renderBrushPreviewDataUrl(preset: BrushPreset): string {
  const cached = brushPreviewCache.get(preset.id);
  if (cached) return cached;

  // Render on a low-res pixel grid then scale up cleanly with zero smoothing
  const gw = 36;
  const gh = 16;
  const grid = document.createElement('canvas');
  grid.width = gw;
  grid.height = gh;
  const gCtx = grid.getContext('2d')!;
  gCtx.imageSmoothingEnabled = false;

  if (preset.tip === 'pixel-shade') {
    // Draw stepped color ramp and shade the right half
    const cols = ['#4a5568', '#68768c', '#8896ad', '#aebcce'];
    for (let i = 0; i < cols.length; i++) {
      gCtx.fillStyle = cols[i];
      gCtx.fillRect(3 + i * 7, 3, 7, 10);
    }
    const shaded = new Set<string>();
    for (let x = 14; x <= 28; x++) {
      drawBrushDab(gCtx, x, 8, preset, '#ffffff', 4, 1, 1, false, false, 0, shaded);
    }
  } else if (preset.tip === 'pixel-dither' || preset.tip === 'pixel-pattern') {
    const color = preset.isEraser ? '#e56b6f' : '#eff0f1';
    for (let y = 2; y < gh - 2; y++) {
      for (let x = 4; x < gw - 4; x++) {
        if (matchesDither(preset.ditherPattern, x, y)) {
          gCtx.fillStyle = color;
          gCtx.fillRect(x, y, 1, 1);
        }
      }
    }
  } else if (preset.tip === 'pixel-spray') {
    gCtx.fillStyle = '#eff0f1';
    const seed = [
      [6, 8], [8, 6], [9, 10], [11, 7], [13, 5], [14, 9], [15, 11],
      [17, 6], [18, 8], [19, 4], [21, 9], [22, 7], [23, 12], [25, 6],
      [27, 9], [28, 5], [29, 8], [30, 10],
    ];
    for (const [x, y] of seed) gCtx.fillRect(x, y, 1, 1);
  } else if (preset.tip === 'pixel-square' && preset.defaultSize <= 2) {
    // Show crisp diagonal pixel-perfect stroke
    const color = preset.isEraser ? '#e56b6f' : '#eff0f1';
    const pts = bresenhamLine(5, 12, 30, 3);
    for (const [x, y] of pts) {
      drawBrushDab(gCtx, x, y, preset, color, preset.defaultSize, 1, 1, false, false);
    }
  } else if (
    preset.tip === 'pixel-diamond' ||
    preset.tip === 'pixel-cross' ||
    preset.tip === 'pixel-round' ||
    preset.tip === 'pixel-iso'
  ) {
    const color = preset.isEraser ? '#e56b6f' : '#eff0f1';
    drawBrushDab(gCtx, Math.floor(gw / 2), Math.floor(gh / 2), preset, color, Math.min(9, preset.defaultSize), 1, 1, false, false);
  } else {
    // Square pixel brush blocks
    const color = preset.isEraser ? '#e56b6f' : '#eff0f1';
    const sz = Math.min(8, Math.max(2, preset.defaultSize));
    drawBrushDab(gCtx, Math.floor(gw / 2), Math.floor(gh / 2), preset, color, sz, 1, 1, false, false);
  }

  const out = document.createElement('canvas');
  const scale = 3;
  out.width = gw * scale;
  out.height = gh * scale;
  const oCtx = out.getContext('2d')!;
  oCtx.imageSmoothingEnabled = false;
  oCtx.drawImage(grid, 0, 0, out.width, out.height);

  const url = out.toDataURL('image/png');
  brushPreviewCache.set(preset.id, url);
  return url;
}
