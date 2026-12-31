import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrushPreset, Layer, MirrorMode, ToolId } from '../../types/studio';
import {
  applySmudgeSegment,
  drawBrushDab,
  drawPixelEllipseOnCtx,
  drawPixelLineOnCtx,
  drawPixelRectOnCtx,
  drawStrokeSegment,
  filterPixelPerfectPoints,
  floodFillCanvas,
  getSymmetryPoints,
} from '../../utils/painting';

interface StudioCanvasProps {
  width: number;
  height: number;
  layers: Layer[];
  activeLayerId: string;
  layerCanvasesRef: React.MutableRefObject<Record<string, HTMLCanvasElement>>;
  renderTick: number;
  activeTool: ToolId;
  activePreset: BrushPreset;
  fgColor: string;
  brushSize: number;
  opacity: number;
  flow: number;
  fillTolerance: number;
  mirrorMode: MirrorMode;
  radialAxes: number;
  flipViewX: boolean;
  showGrid: boolean;
  rotationDeg: number;
  zoom: number;
  pan: { x: number; y: number };
  spaceHeld: boolean;
  onPanChange: (next: { x: number; y: number }) => void;
  onZoomChange: (z: number) => void;
  onSampleColor: (hex: string) => void;
  onMoveLayerOffset: (layerId: string, dx: number, dy: number) => void;
  onCommitStroke: (label: string) => void;
  onOpenPopupPalette: (screenX: number, screenY: number) => void;
  onCursorCoords: (coords: { x: number; y: number } | null) => void;
  channelFilter?: { r: boolean; g: boolean; b: boolean };
  onViewportResize?: (size: { width: number; height: number }) => void;
  onCompositeReady?: (dataUrl: string) => void;
  onBlockedAction?: (message: string) => void;
  onionPrevCanvas?: HTMLCanvasElement | null;
  onionNextCanvas?: HTMLCanvasElement | null;
  onBeforeMutateLayer?: (layerId: string) => HTMLCanvasElement | null;
}

export function StudioCanvas({
  width,
  height,
  layers,
  activeLayerId,
  layerCanvasesRef,
  renderTick,
  activeTool,
  activePreset,
  fgColor,
  brushSize,
  opacity,
  flow,
  fillTolerance,
  mirrorMode,
  radialAxes,
  flipViewX,
  showGrid,
  rotationDeg,
  zoom,
  pan,
  spaceHeld,
  onPanChange,
  onZoomChange,
  onSampleColor,
  onMoveLayerOffset,
  onCommitStroke,
  onOpenPopupPalette,
  onCursorCoords,
  channelFilter = { r: true, g: true, b: true },
  onViewportResize,
  onCompositeReady,
  onBlockedAction,
  onionPrevCanvas = null,
  onionNextCanvas = null,
  onBeforeMutateLayer,
}: StudioCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokeBufferRef = useRef<HTMLCanvasElement | null>(null);
  const strokePointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const shadedSetRef = useRef<Set<string>>(new Set());
  const smudgeSampleRef = useRef<HTMLCanvasElement | null>(null);
  const overviewTimerRef = useRef<number | null>(null);

  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const lastPanClientRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPointRef = useRef<{ x: number; y: number; pressure: number } | null>(null);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const moveStartRef = useRef<{ x: number; y: number } | null>(null);
  const moveAccumRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [cursorCanvas, setCursorCanvas] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (overviewTimerRef.current !== null) {
        window.clearTimeout(overviewTimerRef.current);
      }
    };
  }, []);

  // Composite all layers onto the visible display canvas with zero smoothing
  const composite = useCallback(
    (activeStrokePreview?: { layerId: string; canvas: HTMLCanvasElement; isEraser: boolean }) => {
      const display = displayCanvasRef.current;
      if (!display) return;
      if (display.width !== width || display.height !== height) {
        display.width = width;
        display.height = height;
      }
      const ctx = display.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      ctx.clearRect(0, 0, width, height);

      const drawOnionGhost = (ghost: HTMLCanvasElement | null, tint: string, alpha: number) => {
        if (!ghost) return;
        const tmp = document.createElement('canvas');
        tmp.width = width;
        tmp.height = height;
        const tCtx = tmp.getContext('2d')!;
        tCtx.imageSmoothingEnabled = false;
        tCtx.drawImage(ghost, 0, 0);
        tCtx.globalCompositeOperation = 'source-in';
        tCtx.fillStyle = tint;
        tCtx.fillRect(0, 0, width, height);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = alpha;
        ctx.drawImage(tmp, 0, 0);
        ctx.restore();
      };

      for (const layer of layers) {
        if (!layer.visible) continue;
        const src = layerCanvasesRef.current[layer.id];
        if (!src) continue;

        if (layer.id === activeLayerId && (onionPrevCanvas || onionNextCanvas)) {
          drawOnionGhost(onionPrevCanvas, '#ef5350', 0.3);
          drawOnionGhost(onionNextCanvas, '#34c77b', 0.25);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.globalAlpha = layer.opacity;
        const ox = Math.round(layer.offsetX);
        const oy = Math.round(layer.offsetY);

        if (activeStrokePreview && activeStrokePreview.layerId === layer.id && !activeStrokePreview.isEraser) {
          const tmp = document.createElement('canvas');
          tmp.width = width;
          tmp.height = height;
          const tCtx = tmp.getContext('2d')!;
          tCtx.imageSmoothingEnabled = false;
          tCtx.drawImage(src, ox, oy);
          tCtx.globalCompositeOperation = layer.alphaLock ? 'source-atop' : 'source-over';
          tCtx.globalAlpha = opacity;
          tCtx.drawImage(activeStrokePreview.canvas, ox, oy);
          ctx.drawImage(tmp, 0, 0);
        } else {
          ctx.drawImage(src, ox, oy);
        }

        ctx.restore();
      }

      // Live RGB channel preview filter
      if (!channelFilter.r || !channelFilter.g || !channelFilter.b) {
        const img = ctx.getImageData(0, 0, width, height);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (!channelFilter.r) d[i] = 0;
          if (!channelFilter.g) d[i + 1] = 0;
          if (!channelFilter.b) d[i + 2] = 0;
        }
        ctx.putImageData(img, 0, 0);
      }

      if (onCompositeReady && !activeStrokePreview && !isDrawingRef.current) {
        if (overviewTimerRef.current !== null) {
          window.clearTimeout(overviewTimerRef.current);
        }
        overviewTimerRef.current = window.setTimeout(() => {
          overviewTimerRef.current = null;
          const dc = displayCanvasRef.current;
          if (!dc) return;
          try {
            onCompositeReady(dc.toDataURL('image/png'));
          } catch {
            // ignore snapshot error
          }
        }, 120);
      }
    },
    [activeLayerId, channelFilter.b, channelFilter.g, channelFilter.r, height, layerCanvasesRef, layers, onCompositeReady, onionNextCanvas, onionPrevCanvas, opacity, width]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onViewportResize) return;
    const report = () => {
      onViewportResize({ width: el.clientWidth, height: el.clientHeight });
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onViewportResize]);

  useEffect(() => {
    composite();
  }, [composite, renderTick]);

  useEffect(() => {
    const pv = previewCanvasRef.current;
    if (pv) {
      pv.width = width;
      pv.height = height;
    }
  }, [width, height]);

  // Convert client pointer coordinates accurately into integer-ready canvas pixel coords
  const clientToCanvas = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const container = containerRef.current;
      if (!container) return { x: 0, y: 0 };
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      let dx = clientX - cx - pan.x;
      let dy = clientY - cy - pan.y;

      if (flipViewX) dx = -dx;

      const rad = (-rotationDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = dx * cos - dy * sin;
      const ry = dx * sin + dy * cos;

      return {
        x: rx / zoom + width / 2,
        y: ry / zoom + height / 2,
      };
    },
    [flipViewX, height, pan.x, pan.y, rotationDeg, width, zoom]
  );

  const sampleCompositeColor = useCallback(
    (cx: number, cy: number) => {
      const display = displayCanvasRef.current;
      if (!display) return;
      const x = Math.max(0, Math.min(width - 1, Math.floor(cx)));
      const y = Math.max(0, Math.min(height - 1, Math.floor(cy)));
      const ctx = display.getContext('2d');
      if (!ctx) return;
      const data = ctx.getImageData(x, y, 1, 1).data;
      if (data[3] === 0) return;
      const hex = `#${[data[0], data[1], data[2]]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('')}`;
      onSampleColor(hex);
    },
    [height, onSampleColor, width]
  );

  const getActiveLayer = () => layers.find((l) => l.id === activeLayerId);

  const drawShapeOnCtx = (
    ctx: CanvasRenderingContext2D,
    tool: 'line' | 'rect' | 'ellipse',
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    alphaLock: boolean
  ) => {
    const shapePreset: BrushPreset =
      activePreset.tip === 'pixel-shade' || activePreset.isEraser
        ? {
            ...activePreset,
            tip: 'pixel-square',
            isEraser: false,
          }
        : activePreset;

    const pts0 = getSymmetryPoints(x0, y0, width, height, mirrorMode, radialAxes);
    const pts1 = getSymmetryPoints(x1, y1, width, height, mirrorMode, radialAxes);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = opacity;
    for (let i = 0; i < pts0.length; i++) {
      const p0 = pts0[i];
      const p1 = pts1[i];
      if (tool === 'line') {
        drawPixelLineOnCtx(ctx, p0.x, p0.y, p1.x, p1.y, shapePreset, fgColor, brushSize, flow, alphaLock);
      } else if (tool === 'rect') {
        drawPixelRectOnCtx(ctx, p0.x, p0.y, p1.x, p1.y, shapePreset, fgColor, brushSize, flow, alphaLock);
      } else {
        drawPixelEllipseOnCtx(ctx, p0.x, p0.y, p1.x, p1.y, shapePreset, fgColor, brushSize, flow, alphaLock);
      }
    }
    ctx.restore();
  };

  const renderPixelPerfectBuffer = (
    buf: HTMLCanvasElement,
    rawPoints: Array<{ x: number; y: number }>
  ) => {
    const bCtx = buf.getContext('2d')!;
    bCtx.clearRect(0, 0, width, height);
    const cleaned = filterPixelPerfectPoints(rawPoints);
    for (const pt of cleaned) {
      const symPts = getSymmetryPoints(pt.x, pt.y, width, height, mirrorMode, radialAxes);
      for (const sp of symPts) {
        drawBrushDab(bCtx, sp.x, sp.y, activePreset, fgColor, 1, flow, 1, false, false, sp.angleOffset);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || spaceHeld || activeTool === 'pan') {
      isPanningRef.current = true;
      lastPanClientRef.current = { x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (e.button !== 0) return;

    const pt = clientToCanvas(e.clientX, e.clientY);
    const ix = Math.floor(pt.x);
    const iy = Math.floor(pt.y);

    if (activeTool === 'zoom') {
      onZoomChange(
        e.altKey ? Math.max(0.25, +(zoom / 1.5).toFixed(2)) : Math.min(32, +(zoom * 1.5).toFixed(2))
      );
      return;
    }

    if (activeTool === 'eyedropper' || e.altKey) {
      sampleCompositeColor(ix, iy);
      return;
    }

    const activeLayer = getActiveLayer();
    if (!activeLayer) return;
    if (activeLayer.locked) {
      onBlockedAction?.(`Layer "${activeLayer.name}" is locked`);
      return;
    }
    if (!activeLayer.visible) {
      onBlockedAction?.(`Layer "${activeLayer.name}" is hidden`);
      return;
    }
    const targetCanvas = onBeforeMutateLayer
      ? onBeforeMutateLayer(activeLayer.id)
      : layerCanvasesRef.current[activeLayer.id];
    if (!targetCanvas) return;

    e.currentTarget.setPointerCapture(e.pointerId);

    const ox = Math.round(activeLayer.offsetX);
    const oy = Math.round(activeLayer.offsetY);

    if (activeTool === 'move') {
      isDrawingRef.current = true;
      moveStartRef.current = { x: pt.x, y: pt.y };
      moveAccumRef.current = { x: 0, y: 0 };
      return;
    }

    if (activeTool === 'fill') {
      const ctx = targetCanvas.getContext('2d')!;
      floodFillCanvas(ctx, ix - ox, iy - oy, fgColor, opacity, fillTolerance);
      composite();
      onCommitStroke('Pixel Fill');
      return;
    }

    if (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') {
      isDrawingRef.current = true;
      shapeStartRef.current = { x: ix, y: iy };
      const pv = previewCanvasRef.current;
      if (pv) {
        const pCtx = pv.getContext('2d')!;
        pCtx.clearRect(0, 0, width, height);
        drawShapeOnCtx(pCtx, activeTool, ix, iy, ix, iy, false);
      }
      return;
    }

    isDrawingRef.current = true;
    const adjX = ix - ox;
    const adjY = iy - oy;
    lastPointRef.current = { x: adjX, y: adjY, pressure: 1 };
    shadedSetRef.current = new Set();

    const isSmudge = activeTool === 'smudge' || !!activePreset.isSmudge;
    const isEraser = activeTool === 'eraser' || !!activePreset.isEraser;
    const isShade = activePreset.tip === 'pixel-shade' && !isEraser && !isSmudge;

    if (isSmudge) {
      const sample = document.createElement('canvas');
      sample.width = width;
      sample.height = height;
      const sCtx = sample.getContext('2d')!;
      sCtx.imageSmoothingEnabled = false;
      sCtx.drawImage(targetCanvas, 0, 0);
      smudgeSampleRef.current = sample;
    } else if (isEraser) {
      const ctx = targetCanvas.getContext('2d')!;
      const pts = getSymmetryPoints(adjX, adjY, width, height, mirrorMode, radialAxes);
      for (const p of pts) {
        drawBrushDab(ctx, p.x, p.y, activePreset, fgColor, brushSize, 1, 1, false, true, p.angleOffset);
      }
      composite();
    } else if (isShade) {
      const ctx = targetCanvas.getContext('2d')!;
      const pts = getSymmetryPoints(adjX, adjY, width, height, mirrorMode, radialAxes);
      for (const p of pts) {
        drawBrushDab(ctx, p.x, p.y, activePreset, fgColor, brushSize, flow, 1, activeLayer.alphaLock, false, p.angleOffset, shadedSetRef.current);
      }
      composite();
    } else {
      const buf = document.createElement('canvas');
      buf.width = width;
      buf.height = height;
      strokeBufferRef.current = buf;

      const usePixelPerfect = !!activePreset.pixelPerfect && Math.round(brushSize) === 1;
      if (usePixelPerfect) {
        strokePointsRef.current = [{ x: adjX, y: adjY }];
        renderPixelPerfectBuffer(buf, strokePointsRef.current);
      } else {
        strokePointsRef.current = [];
        const bCtx = buf.getContext('2d')!;
        const pts = getSymmetryPoints(adjX, adjY, width, height, mirrorMode, radialAxes);
        for (const p of pts) {
          drawBrushDab(bCtx, p.x, p.y, activePreset, fgColor, brushSize, flow, 1, false, false, p.angleOffset);
        }
      }
      composite({ layerId: activeLayer.id, canvas: buf, isEraser: false });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = clientToCanvas(e.clientX, e.clientY);
    const ix = Math.floor(pt.x);
    const iy = Math.floor(pt.y);
    setCursorCanvas({ x: ix, y: iy });
    onCursorCoords({ x: ix, y: iy });

    if (isPanningRef.current) {
      const dx = e.clientX - lastPanClientRef.current.x;
      const dy = e.clientY - lastPanClientRef.current.y;
      lastPanClientRef.current = { x: e.clientX, y: e.clientY };
      onPanChange({ x: pan.x + dx, y: pan.y + dy });
      return;
    }

    if (!isDrawingRef.current) return;

    const activeLayer = getActiveLayer();
    if (!activeLayer) return;
    const targetCanvas = layerCanvasesRef.current[activeLayer.id];
    if (!targetCanvas) return;

    if (activeTool === 'move' && moveStartRef.current) {
      moveAccumRef.current.x += pt.x - moveStartRef.current.x;
      moveAccumRef.current.y += pt.y - moveStartRef.current.y;
      moveStartRef.current = { x: pt.x, y: pt.y };
      const stepX = Math.trunc(moveAccumRef.current.x);
      const stepY = Math.trunc(moveAccumRef.current.y);
      if (stepX !== 0 || stepY !== 0) {
        moveAccumRef.current.x -= stepX;
        moveAccumRef.current.y -= stepY;
        onMoveLayerOffset(activeLayer.id, stepX, stepY);
      }
      return;
    }

    if (
      (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') &&
      shapeStartRef.current
    ) {
      const pv = previewCanvasRef.current;
      if (!pv) return;
      const pCtx = pv.getContext('2d')!;
      pCtx.clearRect(0, 0, width, height);
      drawShapeOnCtx(pCtx, activeTool, shapeStartRef.current.x, shapeStartRef.current.y, ix, iy, false);
      return;
    }

    if (!lastPointRef.current) return;
    const ox = Math.round(activeLayer.offsetX);
    const oy = Math.round(activeLayer.offsetY);
    const adjPt = { x: ix - ox, y: iy - oy, pressure: 1 };

    if (adjPt.x === lastPointRef.current.x && adjPt.y === lastPointRef.current.y) {
      return;
    }

    const isSmudge = activeTool === 'smudge' || !!activePreset.isSmudge;
    const isEraser = activeTool === 'eraser' || !!activePreset.isEraser;
    const isShade = activePreset.tip === 'pixel-shade' && !isEraser && !isSmudge;

    if (isSmudge && smudgeSampleRef.current) {
      const ctx = targetCanvas.getContext('2d')!;
      applySmudgeSegment(
        ctx,
        smudgeSampleRef.current,
        lastPointRef.current,
        adjPt,
        brushSize,
        flow * opacity,
        width,
        height,
        mirrorMode,
        radialAxes,
        activeLayer.alphaLock
      );
      composite();
    } else if (isEraser) {
      const ctx = targetCanvas.getContext('2d')!;
      drawStrokeSegment(
        ctx,
        lastPointRef.current,
        adjPt,
        activePreset,
        fgColor,
        brushSize,
        1,
        width,
        height,
        mirrorMode,
        radialAxes,
        false,
        true
      );
      composite();
    } else if (isShade) {
      const ctx = targetCanvas.getContext('2d')!;
      drawStrokeSegment(
        ctx,
        lastPointRef.current,
        adjPt,
        activePreset,
        fgColor,
        brushSize,
        flow,
        width,
        height,
        mirrorMode,
        radialAxes,
        activeLayer.alphaLock,
        false,
        shadedSetRef.current
      );
      composite();
    } else if (strokeBufferRef.current) {
      const usePixelPerfect = !!activePreset.pixelPerfect && Math.round(brushSize) === 1;
      if (usePixelPerfect) {
        // Fill fast drags with integer points before running L-corner cleanup
        const pts = strokePointsRef.current;
        const prev = pts[pts.length - 1];
        const dx = Math.abs(adjPt.x - prev.x);
        const dy = Math.abs(adjPt.y - prev.y);
        if (dx > 1 || dy > 1) {
          const sx = prev.x < adjPt.x ? 1 : -1;
          const sy = prev.y < adjPt.y ? 1 : -1;
          let err = dx - dy;
          let cx = prev.x;
          let cy = prev.y;
          while (cx !== adjPt.x || cy !== adjPt.y) {
            const e2 = 2 * err;
            if (e2 > -dy) { err -= dy; cx += sx; }
            if (e2 < dx) { err += dx; cy += sy; }
            pts.push({ x: cx, y: cy });
          }
        } else {
          pts.push({ x: adjPt.x, y: adjPt.y });
        }
        renderPixelPerfectBuffer(strokeBufferRef.current, pts);
      } else {
        const bCtx = strokeBufferRef.current.getContext('2d')!;
        drawStrokeSegment(
          bCtx,
          lastPointRef.current,
          adjPt,
          activePreset,
          fgColor,
          brushSize,
          flow,
          width,
          height,
          mirrorMode,
          radialAxes,
          false,
          false
        );
      }
      composite({ layerId: activeLayer.id, canvas: strokeBufferRef.current, isEraser: false });
    }

    lastPointRef.current = adjPt;
  };

  const handlePointerUp = () => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const activeLayer = getActiveLayer();
    if (!activeLayer) return;
    const targetCanvas = layerCanvasesRef.current[activeLayer.id];

    if (activeTool === 'move') {
      moveStartRef.current = null;
      onCommitStroke('Move Layer');
      return;
    }

    if (
      (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') &&
      shapeStartRef.current &&
      targetCanvas
    ) {
      const pv = previewCanvasRef.current;
      if (pv) {
        const ctx = targetCanvas.getContext('2d')!;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = activeLayer.alphaLock ? 'source-atop' : 'source-over';
        ctx.drawImage(pv, -Math.round(activeLayer.offsetX), -Math.round(activeLayer.offsetY));
        ctx.restore();
        const pCtx = pv.getContext('2d')!;
        pCtx.clearRect(0, 0, width, height);
      }
      shapeStartRef.current = null;
      composite();
      onCommitStroke(
        activeTool === 'line' ? 'Pixel Line' : activeTool === 'rect' ? 'Pixel Rect' : 'Pixel Ellipse'
      );
      return;
    }

    const isSmudge = activeTool === 'smudge' || !!activePreset.isSmudge;
    const isEraser = activeTool === 'eraser' || !!activePreset.isEraser;
    const isShade = activePreset.tip === 'pixel-shade' && !isEraser && !isSmudge;

    if (!isSmudge && !isEraser && !isShade && strokeBufferRef.current && targetCanvas) {
      const ctx = targetCanvas.getContext('2d')!;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = activeLayer.alphaLock ? 'source-atop' : 'source-over';
      ctx.globalAlpha = opacity;
      ctx.drawImage(strokeBufferRef.current, 0, 0);
      ctx.restore();
      strokeBufferRef.current = null;
      strokePointsRef.current = [];
    }

    smudgeSampleRef.current = null;
    lastPointRef.current = null;
    shadedSetRef.current = new Set();
    composite();
    onCommitStroke(isEraser ? 'Pixel Erase' : isSmudge ? 'Pixel Smudge' : activePreset.name);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      onZoomChange(Math.max(0.25, Math.min(32, +(zoom * factor).toFixed(2))));
    }
  };

  const showPixelCursor =
    cursorCanvas &&
    !spaceHeld &&
    !isPanningRef.current &&
    ['brush', 'eraser', 'smudge', 'line', 'rect', 'ellipse'].includes(activeTool);

  const cursorClass = spaceHeld || activeTool === 'pan'
    ? 'cursor-grab active:cursor-grabbing'
    : activeTool === 'eyedropper'
    ? 'cursor-crosshair'
    : activeTool === 'zoom'
    ? 'cursor-zoom-in'
    : activeTool === 'move'
    ? 'cursor-move'
    : activeTool === 'fill'
    ? 'cursor-crosshair'
    : 'cursor-none';

  // Compute pixel cursor bounding square in canvas pixel coords
  const sRounded = Math.max(1, Math.round(brushSize));
  const curOffset = -Math.floor((sRounded - 1) / 2);
  const curH = activePreset.tip === 'pixel-iso' ? Math.max(1, Math.round(sRounded * 0.5)) : sRounded;
  const curYOff = activePreset.tip === 'pixel-iso' ? -Math.floor((curH - 1) / 2) : curOffset;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        setCursorCanvas(null);
        onCursorCoords(null);
      }}
      onWheel={handleWheel}
      onContextMenu={(e) => {
        e.preventDefault();
        onOpenPopupPalette(e.clientX, e.clientY);
      }}
      className={`studio-workspace-bg relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden touch-none select-none ${cursorClass}`}
    >
      {/* Transformed Crisp Pixel Art Paper Frame */}
      <div
        className="canvas-checkerboard relative shadow-[0_24px_60px_rgba(0,0,0,0.68)] ring-1 ring-[#3d4249]"
        style={{
          width,
          height,
          transform: `translate(${pan.x}px, ${pan.y}px) scaleX(${flipViewX ? -1 : 1}) rotate(${rotationDeg}deg) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <canvas
          ref={displayCanvasRef}
          width={width}
          height={height}
          className="pixelated block h-full w-full"
        />

        {/* Crisp Shape Preview Layer */}
        <canvas
          ref={previewCanvasRef}
          width={width}
          height={height}
          className="pixelated pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Pixel Grid & Tile Subdivision Overlay */}
        {showGrid && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${width} ${height}`}
            shapeRendering="crispEdges"
          >
            <defs>
              {zoom >= 3 && (
                <pattern id="sv-px-grid" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path
                    d="M 1 0 L 0 0 0 1"
                    fill="none"
                    stroke="rgba(61,174,233,0.22)"
                    strokeWidth={1 / zoom}
                  />
                </pattern>
              )}
              <pattern id="sv-tile-grid" width="8" height="8" patternUnits="userSpaceOnUse">
                <path
                  d="M 8 0 L 0 0 0 8"
                  fill="none"
                  stroke="rgba(61,174,233,0.45)"
                  strokeWidth={Math.max(0.05, 1 / zoom)}
                />
              </pattern>
            </defs>
            {zoom >= 3 && <rect width={width} height={height} fill="url(#sv-px-grid)" />}
            <rect width={width} height={height} fill="url(#sv-tile-grid)" />
          </svg>
        )}

        {/* Live Snap-to-Pixel Brush Cursor inside canvas space */}
        {showPixelCursor && cursorCanvas && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox={`0 0 ${width} ${height}`}
            shapeRendering="crispEdges"
          >
            <rect
              x={cursorCanvas.x + curOffset}
              y={cursorCanvas.y + curYOff}
              width={sRounded}
              height={curH}
              fill="none"
              stroke="#3daee9"
              strokeWidth={1.25 / zoom}
            />
            <rect
              x={cursorCanvas.x + curOffset + 1 / zoom}
              y={cursorCanvas.y + curYOff + 1 / zoom}
              width={Math.max(0, sRounded - 2 / zoom)}
              height={Math.max(0, curH - 2 / zoom)}
              fill="none"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth={0.75 / zoom}
            />
          </svg>
        )}

        {/* Mirror / Symmetry Axis Guides */}
        {mirrorMode !== 'none' && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${width} ${height}`}
            shapeRendering="crispEdges"
          >
            {(mirrorMode === 'horizontal' || mirrorMode === 'both') && (
              <line
                x1={width / 2}
                y1={0}
                x2={width / 2}
                y2={height}
                stroke="#3daee9"
                strokeWidth={1.25 / zoom}
                strokeDasharray={`${4 / zoom} ${3 / zoom}`}
              />
            )}
            {(mirrorMode === 'vertical' || mirrorMode === 'both') && (
              <line
                x1={0}
                y1={height / 2}
                x2={width}
                y2={height / 2}
                stroke="#3daee9"
                strokeWidth={1.25 / zoom}
                strokeDasharray={`${4 / zoom} ${3 / zoom}`}
              />
            )}
            {mirrorMode === 'radial' &&
              Array.from({ length: Math.max(3, Math.min(16, radialAxes)) }).map((_, i) => {
                const theta = (i * Math.PI * 2) / Math.max(3, Math.min(16, radialAxes));
                const len = Math.max(width, height);
                return (
                  <line
                    key={i}
                    x1={width / 2}
                    y1={height / 2}
                    x2={width / 2 + Math.cos(theta) * len}
                    y2={height / 2 + Math.sin(theta) * len}
                    stroke="#3daee9"
                    strokeOpacity={0.65}
                    strokeWidth={1 / zoom}
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                  />
                );
              })}
          </svg>
        )}
      </div>

      {flipViewX && (
        <div className="pointer-events-none absolute top-3 left-3 rounded border border-[#3daee9]/40 bg-[#1e2226]/90 px-2.5 py-1 text-[11px] font-medium text-[#3daee9]">
          View Mirrored (M)
        </div>
      )}
    </div>
  );
}
