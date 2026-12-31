import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlipHorizontal2, Maximize2, Pause, Play, Plus, ZoomIn, ZoomOut } from 'lucide-react';
import { AboutView } from './components/about/AboutView';
import { PopupPalette } from './components/canvas/PopupPalette';
import { HorizontalRuler, VerticalRuler } from './components/canvas/RulerOverlay';
import { StudioCanvas } from './components/canvas/StudioCanvas';
import { ExportDialog } from './components/dialogs/ExportDialog';
import { NewCanvasDialog } from './components/dialogs/NewCanvasDialog';
import { AnimationTimeline } from './components/dock/AnimationTimeline';
import { BrushPresetsDock } from './components/dock/BrushPresetsDock';
import { ColorSelectorDock } from './components/dock/ColorSelectorDock';
import { LayersDock } from './components/dock/LayersDock';
import { ProjectsView, SavedProjectMeta } from './components/projects/ProjectsView';
import { RepositoryBrowser } from './components/repo/RepositoryBrowser';
import { MainToolbar } from './components/studio/MainToolbar';
import { MenuBar } from './components/studio/MenuBar';
import { Toolbox } from './components/studio/Toolbox';
import { BRUSH_PRESETS } from './data/brushPresets';
import { INITIAL_RECENT_COLORS } from './data/defaultPalettes';
import {
  AnimationSettings,
  BlendMode,
  BrushPreset,
  HistoryEntry,
  Layer,
  MirrorMode,
  PopupPaletteState,
  ToolId,
  WorkspaceView,
} from './types/studio';
import { createLayerThumbnail } from './utils/painting';
import { createBlankDocument } from './utils/starterArtwork';

const STORAGE_KEY = 'sorevex-pixel-v4';
const PROJECTS_INDEX_KEY = 'sorevex-projects-v1';
const PROJECT_DATA_PREFIX = 'sorevex-proj-data-';
const MAX_HISTORY = 24;

interface SavedDocPayload {
  width: number;
  height: number;
  docTitle?: string;
  layers: Layer[];
  activeLayerId: string;
  animation: AnimationSettings;
  frameDataUrls: Record<string, Record<number, string>>;
}

function loadCanvasFromDataUrl(
  url: string,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    if (!url) {
      resolve(c);
      return;
    }
    const img = new Image();
    img.onload = () => {
      c.getContext('2d')?.drawImage(img, 0, 0);
      resolve(c);
    };
    img.onerror = () => resolve(c);
    img.src = url;
  });
}

function resolveCanvasAtFrame(
  map: Record<number, HTMLCanvasElement> | undefined,
  frame: number
): HTMLCanvasElement | null {
  if (!map) return null;
  if (map[frame]) return map[frame];
  const keys = Object.keys(map)
    .map(Number)
    .filter((k) => k <= frame)
    .sort((a, b) => b - a);
  if (keys.length > 0) return map[keys[0]];
  return null;
}

export default function App() {
  const [view, setView] = useState<WorkspaceView>('projects');
  const [projects, setProjects] = useState<SavedProjectMeta[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('default-sprite-1');
  const [docTitle, setDocTitle] = useState('sprite-1.svx');
  const [docSize, setDocSize] = useState({ width: 64, height: 64 });
  const [layers, setLayers] = useState<Layer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string>('');

  // Keyframe canvas storage: layerId -> frameIndex -> HTMLCanvasElement
  const layerFramesRef = useRef<Record<string, Record<number, HTMLCanvasElement>>>({});
  // Active-frame flat pointer map passed into StudioCanvas for zero-overhead compositing
  const layerCanvasesRef = useRef<Record<string, HTMLCanvasElement>>({});
  const [renderTick, setRenderTick] = useState(0);
  const [overviewUrl, setOverviewUrl] = useState('');

  // Animation state
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timelineVisible, setTimelineVisible] = useState(true);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);
  const [animSettings, setAnimSettings] = useState<AnimationSettings>({
    fps: 10,
    startFrame: 0,
    endFrame: 15,
    loop: true,
    onionSkin: false,
  });

  // History stack
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Tool state
  const [activeTool, setActiveTool] = useState<ToolId>('brush');
  const [activePreset, setActivePreset] = useState<BrushPreset>(BRUSH_PRESETS[0]);
  const [brushSize, setBrushSize] = useState<number>(BRUSH_PRESETS[0].defaultSize);
  const [opacity, setOpacity] = useState<number>(BRUSH_PRESETS[0].defaultOpacity);
  const [flow, setFlow] = useState<number>(BRUSH_PRESETS[0].flow);
  const [fillTolerance, setFillTolerance] = useState<number>(0);

  // Color state (crisp Sweetie 16 deep ink ready on fresh white canvas)
  const [fgColor, setFgColor] = useState<string>('#1a1c2c');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [recentColors, setRecentColors] = useState<string[]>(INITIAL_RECENT_COLORS);
  const [channelFilter, setChannelFilter] = useState({ r: true, g: true, b: true });

  // Canvas view state
  const [mirrorMode, setMirrorMode] = useState<MirrorMode>('none');
  const [radialAxes, setRadialAxes] = useState<number>(6);
  const [flipViewX, setFlipViewX] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showRulers, setShowRulers] = useState<boolean>(true);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(6);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState<boolean>(false);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 460,
  });

  // Docks & dialogs
  const [rightDockOpen, setRightDockOpen] = useState<boolean>(true);
  const [newDocOpen, setNewDocOpen] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [popup, setPopup] = useState<PopupPaletteState>({ open: false, screenX: 0, screenY: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeLayer = layers.find((l) => l.id === activeLayerId) || layers[layers.length - 1];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const syncActiveFrameCanvases = useCallback((frameIdx: number, layerList: Layer[]) => {
    const map: Record<string, HTMLCanvasElement> = {};
    for (const l of layerList) {
      const c = resolveCanvasAtFrame(layerFramesRef.current[l.id], frameIdx);
      if (c) map[l.id] = c;
    }
    layerCanvasesRef.current = map;
  }, []);

  const fitCanvasToViewport = useCallback(
    (w: number, h: number) => {
      const availW = Math.max(360, window.innerWidth - (rightDockOpen ? 390 : 88) - 44);
      const timelineH = timelineVisible ? (timelineCollapsed ? 32 : 168) : 0;
      const availH = Math.max(220, window.innerHeight - 138 - timelineH);
      const fit = Math.min(availW / w, availH / h, 16);
      const niceFit = fit >= 2 ? Math.max(1, Math.floor(fit)) : Math.max(0.25, +fit.toFixed(2));
      setZoom(niceFit);
      setPan({ x: 0, y: 0 });
      setRotationDeg(0);
    },
    [rightDockOpen, timelineCollapsed, timelineVisible]
  );

  const snapshotHistory = useCallback(
    (label: string, nextLayers: Layer[], nextActiveId: string, frameIdx: number) => {
      const layerDataUrls: Record<string, string> = {};
      for (const l of nextLayers) {
        const c = resolveCanvasAtFrame(layerFramesRef.current[l.id], frameIdx);
        if (c) layerDataUrls[l.id] = c.toDataURL('image/png');
      }
      const entry: HistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `${label} (f${frameIdx})`,
        timestamp: Date.now(),
        activeLayerId: nextActiveId,
        frameIndex: frameIdx,
        layers: nextLayers.map((l) => ({ ...l, keyframes: [...l.keyframes] })),
        layerDataUrls,
      };
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const combined = [...sliced, entry].slice(-MAX_HISTORY);
        setHistoryIndex(combined.length - 1);
        return combined;
      });
    },
    [historyIndex]
  );

  const loadStarterScene = useCallback(() => {
    setIsPlaying(false);
    const blank = createBlankDocument(64, 64, '#ffffff');
    layerFramesRef.current = blank.frames;
    setDocTitle(blank.title);
    setDocSize({ width: blank.width, height: blank.height });
    setAnimSettings({
      fps: blank.fps,
      startFrame: blank.startFrame,
      endFrame: blank.endFrame,
      loop: true,
      onionSkin: false,
    });
    setCurrentFrame(0);
    syncActiveFrameCanvases(0, blank.layers);
    setLayers(blank.layers);
    const topEditable = blank.layers[blank.layers.length - 1];
    setActiveLayerId(topEditable.id);
    setRenderTick((t) => t + 1);
    fitCanvasToViewport(blank.width, blank.height);

    const urls: Record<string, string> = {};
    for (const l of blank.layers) {
      const c = resolveCanvasAtFrame(blank.frames[l.id], 0);
      if (c) urls[l.id] = c.toDataURL('image/png');
    }
    setHistory([
      {
        id: `hist-start-${Date.now()}`,
        label: 'Blank Canvas',
        timestamp: Date.now(),
        activeLayerId: topEditable.id,
        frameIndex: 0,
        layers: blank.layers.map((l) => ({ ...l, keyframes: [...l.keyframes] })),
        layerDataUrls: urls,
      },
    ]);
    setHistoryIndex(0);
  }, [fitCanvasToViewport, syncActiveFrameCanvases]);

  const persistProjectSnapshot = useCallback(
    (
      projId: string,
      title: string,
      size: { width: number; height: number },
      layerList: Layer[],
      activeId: string,
      anim: AnimationSettings,
      frames: Record<string, Record<number, HTMLCanvasElement>>,
      previewThumb?: string
    ) => {
      try {
        const frameDataUrls: Record<string, Record<number, string>> = {};
        for (const l of layerList) {
          frameDataUrls[l.id] = {};
          const fMap = frames[l.id] || {};
          for (const [k, c] of Object.entries(fMap)) {
            frameDataUrls[l.id][Number(k)] = c.toDataURL('image/png');
          }
        }
        const payload: SavedDocPayload = {
          width: size.width,
          height: size.height,
          docTitle: title,
          layers: layerList,
          activeLayerId: activeId,
          animation: anim,
          frameDataUrls,
        };
        localStorage.setItem(`${PROJECT_DATA_PREFIX}${projId}`, JSON.stringify(payload));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

        const thumb = previewThumb || (() => {
          const flat = document.createElement('canvas');
          flat.width = size.width;
          flat.height = size.height;
          const fCtx = flat.getContext('2d')!;
          fCtx.imageSmoothingEnabled = false;
          for (const l of layerList) {
            if (!l.visible) continue;
            const c = resolveCanvasAtFrame(frames[l.id], 0);
            if (c) fCtx.drawImage(c, l.offsetX, l.offsetY);
          }
          return flat.toDataURL('image/png');
        })();

        const meta: SavedProjectMeta = {
          id: projId,
          title,
          width: size.width,
          height: size.height,
          fps: anim.fps,
          frameCount: anim.endFrame - anim.startFrame + 1,
          layerCount: layerList.length,
          updatedAt: Date.now(),
          thumbnail: thumb,
        };

        setProjects((prev) => {
          const next = [meta, ...prev.filter((p) => p.id !== projId)];
          localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
          return next;
        });
      } catch {
        // Ignore localStorage quota overflow
      }
    },
    []
  );

  // Boot from localStorage or open fresh blank animation canvas
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as SavedDocPayload;
          if (parsed.layers?.length && parsed.width && parsed.height && parsed.frameDataUrls) {
            const loadedFrames: Record<string, Record<number, HTMLCanvasElement>> = {};
            for (const l of parsed.layers) {
              loadedFrames[l.id] = {};
              const fMap = parsed.frameDataUrls[l.id] || {};
              for (const [k, url] of Object.entries(fMap)) {
                loadedFrames[l.id][Number(k)] = await loadCanvasFromDataUrl(
                  url,
                  parsed.width,
                  parsed.height
                );
              }
            }
            if (cancelled) return;
            layerFramesRef.current = loadedFrames;
            setDocTitle(parsed.docTitle || 'animation.svx');
            setDocSize({ width: parsed.width, height: parsed.height });
            const settings = parsed.animation || {
              fps: 12,
              startFrame: 0,
              endFrame: 11,
              loop: true,
              onionSkin: false,
            };
            setAnimSettings(settings);
            setCurrentFrame(settings.startFrame);
            syncActiveFrameCanvases(settings.startFrame, parsed.layers);
            setLayers(parsed.layers);
            setActiveLayerId(parsed.activeLayerId || parsed.layers[parsed.layers.length - 1].id);
            setRenderTick((t) => t + 1);
            fitCanvasToViewport(parsed.width, parsed.height);

            const urls: Record<string, string> = {};
            for (const l of parsed.layers) {
              const c = resolveCanvasAtFrame(loadedFrames[l.id], settings.startFrame);
              if (c) urls[l.id] = c.toDataURL('image/png');
            }
            setHistory([
              {
                id: 'hist-init',
                label: 'Restored Project',
                timestamp: Date.now(),
                activeLayerId: parsed.activeLayerId || parsed.layers[parsed.layers.length - 1].id,
                frameIndex: settings.startFrame,
                layers: parsed.layers.map((l) => ({ ...l, keyframes: [...l.keyframes] })),
                layerDataUrls: urls,
              },
            ]);
            setHistoryIndex(0);
            return;
          }
        } catch {
          // Ignore corrupt local save
        }
      }
      if (!cancelled) {
        loadStarterScene();
        const savedListRaw = localStorage.getItem(PROJECTS_INDEX_KEY);
        if (savedListRaw) {
          try {
            const parsedList = JSON.parse(savedListRaw) as SavedProjectMeta[];
            if (Array.isArray(parsedList) && parsedList.length > 0) {
              setProjects(parsedList);
              setActiveProjectId(parsedList[0].id);
            }
          } catch {
            // ignore corrupt list
          }
        }
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync canvas pointers whenever frame changes
  useEffect(() => {
    if (!layers.length) return;
    syncActiveFrameCanvases(currentFrame, layers);
    setRenderTick((t) => t + 1);
  }, [currentFrame, layers, syncActiveFrameCanvases]);

  // Animation playback loop using requestAnimationFrame timed to FPS
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();
    const frameInterval = 1000 / Math.max(1, animSettings.fps);

    const step = (now: number) => {
      if (now - lastTime >= frameInterval) {
        lastTime = now - ((now - lastTime) % frameInterval);
        setCurrentFrame((prev) => {
          if (prev >= animSettings.endFrame) {
            if (animSettings.loop) return animSettings.startFrame;
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [animSettings.endFrame, animSettings.fps, animSettings.loop, animSettings.startFrame, isPlaying]);

  // Compute onion skin ghost canvases when paused & enabled
  const { onionPrevCanvas, onionNextCanvas } = useMemo(() => {
    if (!animSettings.onionSkin || isPlaying || !activeLayerId) {
      return { onionPrevCanvas: null, onionNextCanvas: null };
    }
    const fMap = layerFramesRef.current[activeLayerId];
    const layer = layers.find((l) => l.id === activeLayerId);
    if (!fMap || !layer || !layer.isAnimated) {
      return { onionPrevCanvas: null, onionNextCanvas: null };
    }
    const prevIdx = [...layer.keyframes].reverse().find((k) => k < currentFrame);
    const nextIdx = layer.keyframes.find((k) => k > currentFrame);
    return {
      onionPrevCanvas: prevIdx !== undefined ? fMap[prevIdx] ?? null : null,
      onionNextCanvas: nextIdx !== undefined ? fMap[nextIdx] ?? null : null,
    };
    // renderTick forces recompute when keyframes mutate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLayerId, animSettings.onionSkin, currentFrame, isPlaying, layers, renderTick]);

  // Ensure initial default blank project appears in the Projects home page list
  useEffect(() => {
    if (!layers.length) return;
    setProjects((prev) => {
      if (prev.length > 0) return prev;
      const initial: SavedProjectMeta = {
        id: activeProjectId,
        title: docTitle,
        width: docSize.width,
        height: docSize.height,
        fps: animSettings.fps,
        frameCount: animSettings.endFrame - animSettings.startFrame + 1,
        layerCount: layers.length,
        updatedAt: Date.now(),
        thumbnail: overviewUrl || '',
      };
      try {
        localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify([initial]));
      } catch {
        // ignore
      }
      return [initial];
    });
  }, [activeProjectId, animSettings.endFrame, animSettings.fps, animSettings.startFrame, docSize.height, docSize.width, docTitle, layers.length, overviewUrl]);

  // Generate crisp per-frame thumbnails for the Animation Timeline exposure sheet
  const frameThumbnails = useMemo(() => {
    const out: Record<string, Record<number, string>> = {};
    for (const layer of layers) {
      out[layer.id] = {};
      const fMap = layerFramesRef.current[layer.id];
      if (!fMap) continue;
      for (const kf of layer.keyframes) {
        const c = fMap[kf];
        if (c) out[layer.id][kf] = createLayerThumbnail(c, 36);
      }
    }
    return out;
    // renderTick forces refresh whenever a frame canvas mutates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers, renderTick]);

  // Ensure drawing on a held frame auto-creates an independent keyframe clone
  const ensureEditableKeyframe = useCallback(
    (layerId: string): HTMLCanvasElement | null => {
      const layer = layers.find((l) => l.id === layerId);
      if (!layer) return null;
      if (!layerFramesRef.current[layerId]) {
        layerFramesRef.current[layerId] = {};
      }
      const fMap = layerFramesRef.current[layerId];

      // Static layers always edit their frame 0 canvas directly
      if (!layer.isAnimated) {
        if (!fMap[0]) {
          const c = document.createElement('canvas');
          c.width = docSize.width;
          c.height = docSize.height;
          fMap[0] = c;
        }
        layerCanvasesRef.current[layerId] = fMap[0];
        return fMap[0];
      }

      if (fMap[currentFrame]) {
        layerCanvasesRef.current[layerId] = fMap[currentFrame];
        return fMap[currentFrame];
      }

      // Clone currently held frame into a new explicit keyframe at currentFrame
      const clone = document.createElement('canvas');
      clone.width = docSize.width;
      clone.height = docSize.height;
      const held = resolveCanvasAtFrame(fMap, currentFrame);
      if (held) clone.getContext('2d')?.drawImage(held, 0, 0);
      fMap[currentFrame] = clone;
      layerCanvasesRef.current[layerId] = clone;

      setLayers((prev) =>
        prev.map((l) =>
          l.id === layerId && !l.keyframes.includes(currentFrame)
            ? { ...l, keyframes: [...l.keyframes, currentFrame].sort((a, b) => a - b) }
            : l
        )
      );
      return clone;
    },
    [currentFrame, docSize.height, docSize.width, layers]
  );

  const refreshLayerThumbnails = useCallback(
    (list: Layer[], frameIdx: number) =>
      list.map((l) => {
        const c = resolveCanvasAtFrame(layerFramesRef.current[l.id], frameIdx);
        return c ? { ...l, thumbnail: createLayerThumbnail(c) } : l;
      }),
    []
  );

  const pushRecentColor = useCallback((hex: string) => {
    const clean = hex.toLowerCase();
    setRecentColors((prev) => [clean, ...prev.filter((c) => c.toLowerCase() !== clean)].slice(0, 12));
  }, []);

  const handleSelectColor = useCallback(
    (hex: string) => {
      setFgColor(hex);
      pushRecentColor(hex);
    },
    [pushRecentColor]
  );

  const handleSelectPreset = useCallback((preset: BrushPreset) => {
    setActivePreset(preset);
    setBrushSize(preset.defaultSize);
    setOpacity(preset.defaultOpacity);
    setFlow(preset.flow);
    if (preset.isEraser) setActiveTool('eraser');
    else if (preset.isSmudge) setActiveTool('smudge');
    else setActiveTool('brush');
  }, []);

  const handleCommitStroke = useCallback(
    (label: string) => {
      const updated = refreshLayerThumbnails(layers, currentFrame);
      setLayers(updated);
      setRenderTick((t) => t + 1);
      snapshotHistory(label, updated, activeLayerId, currentFrame);
    },
    [activeLayerId, currentFrame, layers, refreshLayerThumbnails, snapshotHistory]
  );

  const restoreHistoryIndex = useCallback(
    async (index: number) => {
      const entry = history[index];
      if (!entry) return;
      setIsPlaying(false);
      for (const l of entry.layers) {
        if (!layerFramesRef.current[l.id]) layerFramesRef.current[l.id] = {};
        const key = l.isAnimated ? entry.frameIndex : 0;
        layerFramesRef.current[l.id][key] = await loadCanvasFromDataUrl(
          entry.layerDataUrls[l.id] || '',
          docSize.width,
          docSize.height
        );
      }
      setCurrentFrame(entry.frameIndex);
      syncActiveFrameCanvases(entry.frameIndex, entry.layers);
      setLayers(entry.layers.map((l) => ({ ...l, keyframes: [...l.keyframes] })));
      setActiveLayerId(entry.activeLayerId);
      setHistoryIndex(index);
      setRenderTick((t) => t + 1);
    },
    [docSize.height, docSize.width, history, syncActiveFrameCanvases]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) restoreHistoryIndex(historyIndex - 1);
  }, [historyIndex, restoreHistoryIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) restoreHistoryIndex(historyIndex + 1);
  }, [history.length, historyIndex, restoreHistoryIndex]);

  // Animation keyframe CRUD
  const handleAddBlankKeyframe = useCallback(() => {
    if (!activeLayer || activeLayer.locked) return;
    setIsPlaying(false);
    const blank = document.createElement('canvas');
    blank.width = docSize.width;
    blank.height = docSize.height;
    if (!layerFramesRef.current[activeLayer.id]) layerFramesRef.current[activeLayer.id] = {};
    layerFramesRef.current[activeLayer.id][currentFrame] = blank;
    layerCanvasesRef.current[activeLayer.id] = blank;

    const next = layers.map((l) =>
      l.id === activeLayer.id
        ? {
            ...l,
            isAnimated: true,
            keyframes: Array.from(new Set([...l.keyframes, currentFrame])).sort((a, b) => a - b),
            thumbnail: createLayerThumbnail(blank),
          }
        : l
    );
    setLayers(next);
    setRenderTick((t) => t + 1);
    snapshotHistory('Blank Keyframe', next, activeLayer.id, currentFrame);
    showToast(`Blank keyframe at frame ${currentFrame}`);
  }, [activeLayer, currentFrame, docSize.height, docSize.width, layers, showToast, snapshotHistory]);

  const handleDuplicateKeyframe = useCallback(() => {
    if (!activeLayer || activeLayer.locked) return;
    setIsPlaying(false);
    const src = resolveCanvasAtFrame(layerFramesRef.current[activeLayer.id], currentFrame);
    const targetFrame = Math.min(47, currentFrame + 1);
    const copy = document.createElement('canvas');
    copy.width = docSize.width;
    copy.height = docSize.height;
    if (src) copy.getContext('2d')?.drawImage(src, 0, 0);
    if (!layerFramesRef.current[activeLayer.id]) layerFramesRef.current[activeLayer.id] = {};
    layerFramesRef.current[activeLayer.id][targetFrame] = copy;

    const next = layers.map((l) =>
      l.id === activeLayer.id
        ? {
            ...l,
            isAnimated: true,
            keyframes: Array.from(new Set([...l.keyframes, targetFrame])).sort((a, b) => a - b),
          }
        : l
    );
    setLayers(next);
    setAnimSettings((prev) => ({
      ...prev,
      endFrame: Math.max(prev.endFrame, targetFrame),
    }));
    setCurrentFrame(targetFrame);
    syncActiveFrameCanvases(targetFrame, next);
    setRenderTick((t) => t + 1);
    snapshotHistory('Duplicate Keyframe', next, activeLayer.id, targetFrame);
    showToast(`Duplicated to frame ${targetFrame}`);
  }, [activeLayer, currentFrame, docSize.height, docSize.width, layers, showToast, snapshotHistory, syncActiveFrameCanvases]);

  const handleDeleteKeyframe = useCallback(() => {
    if (!activeLayer || activeLayer.locked || activeLayer.keyframes.length <= 1) return;
    if (!activeLayer.keyframes.includes(currentFrame)) return;
    setIsPlaying(false);
    delete layerFramesRef.current[activeLayer.id]?.[currentFrame];
    const next = layers.map((l) =>
      l.id === activeLayer.id
        ? { ...l, keyframes: l.keyframes.filter((k) => k !== currentFrame) }
        : l
    );
    syncActiveFrameCanvases(currentFrame, next);
    setLayers(next);
    setRenderTick((t) => t + 1);
    snapshotHistory('Remove Keyframe', next, activeLayer.id, currentFrame);
  }, [activeLayer, currentFrame, layers, snapshotHistory, syncActiveFrameCanvases]);

  // Layer management actions
  const handleAddLayer = () => {
    const id = `layer-${Date.now()}`;
    const c = document.createElement('canvas');
    c.width = docSize.width;
    c.height = docSize.height;
    layerFramesRef.current[id] = { [currentFrame]: c };
    layerCanvasesRef.current[id] = c;
    const newLayer: Layer = {
      id,
      name: `Animation Layer ${layers.length + 1}`,
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      locked: false,
      alphaLock: false,
      thumbnail: createLayerThumbnail(c),
      offsetX: 0,
      offsetY: 0,
      keyframes: [currentFrame],
      isAnimated: true,
    };
    const next = [...layers, newLayer];
    setLayers(next);
    setActiveLayerId(id);
    setRenderTick((t) => t + 1);
    snapshotHistory('Add Layer', next, id, currentFrame);
  };

  const handleDuplicateLayer = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const orig = layers[idx];
    const copyId = `layer-copy-${Date.now()}`;
    const origFrames = layerFramesRef.current[id] || {};
    const copiedFrames: Record<number, HTMLCanvasElement> = {};
    for (const [k, c] of Object.entries(origFrames)) {
      const nc = document.createElement('canvas');
      nc.width = docSize.width;
      nc.height = docSize.height;
      nc.getContext('2d')?.drawImage(c, 0, 0);
      copiedFrames[Number(k)] = nc;
    }
    layerFramesRef.current[copyId] = copiedFrames;
    const curC = resolveCanvasAtFrame(copiedFrames, currentFrame);
    if (curC) layerCanvasesRef.current[copyId] = curC;

    const dup: Layer = {
      ...orig,
      id: copyId,
      name: `${orig.name} Copy`,
      keyframes: [...orig.keyframes],
      thumbnail: curC ? createLayerThumbnail(curC) : orig.thumbnail,
    };
    const next = [...layers.slice(0, idx + 1), dup, ...layers.slice(idx + 1)];
    setLayers(next);
    setActiveLayerId(copyId);
    setRenderTick((t) => t + 1);
    snapshotHistory('Duplicate Layer', next, copyId, currentFrame);
  };

  const handleDeleteLayer = (id: string) => {
    if (layers.length <= 1) return;
    const idx = layers.findIndex((l) => l.id === id);
    const next = layers.filter((l) => l.id !== id);
    delete layerFramesRef.current[id];
    delete layerCanvasesRef.current[id];
    const nextActive = next[Math.max(0, idx - 1)].id;
    setLayers(next);
    setActiveLayerId(nextActive);
    setRenderTick((t) => t + 1);
    snapshotHistory('Delete Layer', next, nextActive, currentFrame);
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const target = dir === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= layers.length) return;
    const next = [...layers];
    [next[idx], next[target]] = [next[target], next[idx]];
    setLayers(next);
    setRenderTick((t) => t + 1);
    snapshotHistory('Reorder Layer', next, activeLayerId, currentFrame);
  };

  const handleMergeDown = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx <= 0) return;
    const upper = layers[idx];
    const lower = layers[idx - 1];
    const upperCanvas = resolveCanvasAtFrame(layerFramesRef.current[upper.id], currentFrame);
    const lowerCanvas = ensureEditableKeyframe(lower.id);
    if (!upperCanvas || !lowerCanvas) return;

    const lCtx = lowerCanvas.getContext('2d')!;
    lCtx.save();
    lCtx.globalCompositeOperation = upper.blendMode;
    lCtx.globalAlpha = upper.opacity;
    lCtx.drawImage(upperCanvas, upper.offsetX - lower.offsetX, upper.offsetY - lower.offsetY);
    lCtx.restore();

    delete layerFramesRef.current[upper.id];
    delete layerCanvasesRef.current[upper.id];
    const next = layers
      .filter((l) => l.id !== upper.id)
      .map((l) => (l.id === lower.id ? { ...l, thumbnail: createLayerThumbnail(lowerCanvas) } : l));
    setLayers(next);
    setActiveLayerId(lower.id);
    setRenderTick((t) => t + 1);
    snapshotHistory('Merge Down', next, lower.id, currentFrame);
  };

  const getFlattenedCanvas = useCallback(
    (format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png') => {
      const flat = document.createElement('canvas');
      flat.width = docSize.width;
      flat.height = docSize.height;
      const ctx = flat.getContext('2d')!;
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, flat.width, flat.height);
      }
      for (const layer of layers) {
        if (!layer.visible) continue;
        const c = resolveCanvasAtFrame(layerFramesRef.current[layer.id], currentFrame);
        if (!c) continue;
        ctx.save();
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.globalAlpha = layer.opacity;
        ctx.drawImage(c, layer.offsetX, layer.offsetY);
        ctx.restore();
      }
      return flat;
    },
    [currentFrame, docSize.height, docSize.width, layers]
  );

  const handleFlattenAll = () => {
    if (layers.length <= 1) return;
    const flat = getFlattenedCanvas('image/png');
    const id = `layer-flat-${Date.now()}`;
    layerFramesRef.current = { [id]: { [currentFrame]: flat } };
    layerCanvasesRef.current = { [id]: flat };
    const next: Layer[] = [
      {
        id,
        name: 'Flattened Frame',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        locked: false,
        alphaLock: false,
        thumbnail: createLayerThumbnail(flat),
        offsetX: 0,
        offsetY: 0,
        keyframes: [currentFrame],
        isAnimated: true,
      },
    ];
    setLayers(next);
    setActiveLayerId(id);
    setRenderTick((t) => t + 1);
    snapshotHistory('Flatten Frame', next, id, currentFrame);
  };

  const handleClearLayer = useCallback(() => {
    if (!activeLayer) return;
    if (activeLayer.locked) {
      showToast(`Layer "${activeLayer.name}" is locked`);
      return;
    }
    const c = ensureEditableKeyframe(activeLayer.id);
    if (!c) return;
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
    handleCommitStroke('Clear Layer');
  }, [activeLayer, ensureEditableKeyframe, handleCommitStroke, showToast]);

  const handleFillLayerFg = () => {
    if (!activeLayer || activeLayer.locked) return;
    const c = ensureEditableKeyframe(activeLayer.id);
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.save();
    ctx.globalCompositeOperation = activeLayer.alphaLock ? 'source-atop' : 'source-over';
    ctx.fillStyle = fgColor;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
    handleCommitStroke('Fill Foreground');
  };

  const handleUpdateLayer = (id: string, patch: Partial<Layer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setRenderTick((t) => t + 1);
  };

  const handleMoveLayerOffset = (id: string, dx: number, dy: number) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, offsetX: l.offsetX + dx, offsetY: l.offsetY + dy } : l))
    );
    setRenderTick((t) => t + 1);
  };

  const handleCreateDocument = (opts: {
    width: number;
    height: number;
    background: string | 'transparent';
    title?: string;
  }) => {
    setIsPlaying(false);
    const newId = `proj-${Date.now()}`;
    const doc = createBlankDocument(opts.width, opts.height, opts.background);
    const title = opts.title || doc.title;
    layerFramesRef.current = doc.frames;
    setActiveProjectId(newId);
    setDocTitle(title);
    setDocSize({ width: doc.width, height: doc.height });
    const nextAnim: AnimationSettings = {
      fps: doc.fps,
      startFrame: doc.startFrame,
      endFrame: doc.endFrame,
      loop: true,
      onionSkin: false,
    };
    setAnimSettings(nextAnim);
    setCurrentFrame(0);
    syncActiveFrameCanvases(0, doc.layers);
    setLayers(doc.layers);
    const topId = doc.layers[doc.layers.length - 1].id;
    setActiveLayerId(topId);
    setRenderTick((t) => t + 1);
    fitCanvasToViewport(doc.width, doc.height);

    const urls: Record<string, string> = {};
    for (const l of doc.layers) {
      const c = resolveCanvasAtFrame(doc.frames[l.id], 0);
      if (c) urls[l.id] = c.toDataURL('image/png');
    }
    setHistory([
      {
        id: `hist-new-${Date.now()}`,
        label: 'New Sprite Project',
        timestamp: Date.now(),
        activeLayerId: topId,
        frameIndex: 0,
        layers: doc.layers.map((l) => ({ ...l, keyframes: [...l.keyframes] })),
        layerDataUrls: urls,
      },
    ]);
    setHistoryIndex(0);
    persistProjectSnapshot(newId, title, { width: doc.width, height: doc.height }, doc.layers, topId, nextAnim, doc.frames);
    setView('studio');
    showToast(`Created ${opts.width} × ${opts.height} px sprite project`);
  };

  const handleOpenProject = useCallback(
    async (projectId: string) => {
      if (projectId === activeProjectId && layers.length) {
        setView('studio');
        return;
      }
      // Save current project before switching
      if (layers.length) {
        persistProjectSnapshot(
          activeProjectId,
          docTitle,
          docSize,
          layers,
          activeLayerId,
          animSettings,
          layerFramesRef.current,
          overviewUrl
        );
      }
      const raw = localStorage.getItem(`${PROJECT_DATA_PREFIX}${projectId}`);
      if (!raw) {
        setActiveProjectId(projectId);
        setView('studio');
        return;
      }
      try {
        const parsed = JSON.parse(raw) as SavedDocPayload;
        const loadedFrames: Record<string, Record<number, HTMLCanvasElement>> = {};
        for (const l of parsed.layers) {
          loadedFrames[l.id] = {};
          const fMap = parsed.frameDataUrls[l.id] || {};
          for (const [k, url] of Object.entries(fMap)) {
            loadedFrames[l.id][Number(k)] = await loadCanvasFromDataUrl(url, parsed.width, parsed.height);
          }
        }
        layerFramesRef.current = loadedFrames;
        setActiveProjectId(projectId);
        setDocTitle(parsed.docTitle || 'sprite.svx');
        setDocSize({ width: parsed.width, height: parsed.height });
        setAnimSettings(parsed.animation);
        setCurrentFrame(parsed.animation.startFrame);
        syncActiveFrameCanvases(parsed.animation.startFrame, parsed.layers);
        setLayers(parsed.layers);
        const topId = parsed.activeLayerId || parsed.layers[parsed.layers.length - 1].id;
        setActiveLayerId(topId);
        setRenderTick((t) => t + 1);
        fitCanvasToViewport(parsed.width, parsed.height);
        setView('studio');
      } catch {
        showToast('Could not load saved project');
      }
    },
    [activeLayerId, activeProjectId, animSettings, docSize, docTitle, fitCanvasToViewport, layers, overviewUrl, persistProjectSnapshot, showToast, syncActiveFrameCanvases]
  );

  const handleDuplicateProject = (projectId: string) => {
    const srcMeta = projects.find((p) => p.id === projectId);
    if (!srcMeta) return;
    const copyId = `proj-${Date.now()}`;
    const copyTitle = `${srcMeta.title.replace(/\.svx$/, '')}-copy.svx`;
    const raw = localStorage.getItem(`${PROJECT_DATA_PREFIX}${projectId}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as SavedDocPayload;
        parsed.docTitle = copyTitle;
        localStorage.setItem(`${PROJECT_DATA_PREFIX}${copyId}`, JSON.stringify(parsed));
      } catch {
        // ignore
      }
    }
    const copyMeta: SavedProjectMeta = {
      ...srcMeta,
      id: copyId,
      title: copyTitle,
      updatedAt: Date.now(),
    };
    setProjects((prev) => {
      const next = [copyMeta, ...prev];
      localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
      return next;
    });
    showToast(`Duplicated ${srcMeta.title}`);
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) return;
    localStorage.removeItem(`${PROJECT_DATA_PREFIX}${projectId}`);
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
      if (projectId === activeProjectId && next[0]) {
        setActiveProjectId(next[0].id);
      }
      return next;
    });
    showToast('Deleted project');
  };

  const handleRenameProject = (projectId: string, title: string) => {
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === projectId ? { ...p, title, updatedAt: Date.now() } : p));
      localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
      return next;
    });
    if (projectId === activeProjectId) {
      setDocTitle(title);
    }
  };

  const handleSaveLocal = useCallback(() => {
    try {
      persistProjectSnapshot(
        activeProjectId,
        docTitle,
        docSize,
        layers,
        activeLayerId,
        animSettings,
        layerFramesRef.current,
        overviewUrl
      );
      showToast(`Saved ${docTitle}`);
    } catch {
      showToast('Project too large for local storage — export frames instead');
    }
  }, [activeLayerId, activeProjectId, animSettings, docSize, docTitle, layers, overviewUrl, persistProjectSnapshot, showToast]);

  const handleImportImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const id = `layer-img-${Date.now()}`;
        const c = document.createElement('canvas');
        c.width = docSize.width;
        c.height = docSize.height;
        const ctx = c.getContext('2d')!;
        const scale = Math.min(docSize.width / img.width, docSize.height / img.height, 1);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (docSize.width - dw) / 2, (docSize.height - dh) / 2, dw, dh);
        layerFramesRef.current[id] = { [currentFrame]: c };
        layerCanvasesRef.current[id] = c;

        const next: Layer[] = [
          ...layers,
          {
            id,
            name: file.name.replace(/\.[^.]+$/, '').slice(0, 22),
            visible: true,
            opacity: 1,
            blendMode: 'source-over',
            locked: false,
            alphaLock: false,
            thumbnail: createLayerThumbnail(c),
            offsetX: 0,
            offsetY: 0,
            keyframes: [currentFrame],
            isAnimated: true,
          },
        ];
        setLayers(next);
        setActiveLayerId(id);
        setRenderTick((t) => t + 1);
        snapshotHistory('Import Image', next, id, currentFrame);
        showToast(`Imported ${file.name}`);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setPopup((p) => ({ ...p, open: false }));
        setNewDocOpen(false);
        setExportOpen(false);
        return;
      }

      if (view !== 'studio') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveLocal();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNewDocOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setExportOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        fileInputRef.current?.click();
        return;
      }
      if (e.key === 'Delete') {
        e.preventDefault();
        handleClearLayer();
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(32, +(z * 1.25).toFixed(2)));
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.25, +(z / 1.25).toFixed(2)));
        return;
      }
      if (e.key === ',') {
        setIsPlaying(false);
        setCurrentFrame((f) => (f <= animSettings.startFrame ? animSettings.endFrame : f - 1));
        return;
      }
      if (e.key === '.') {
        setIsPlaying(false);
        setCurrentFrame((f) => (f >= animSettings.endFrame ? animSettings.startFrame : f + 1));
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'p') setIsPlaying((p) => !p);
      else if (k === 'b') setActiveTool('brush');
      else if (k === 'e') setActiveTool((t) => (t === 'eraser' ? 'brush' : 'eraser'));
      else if (k === 's') setActiveTool('smudge');
      else if (k === 'f') setActiveTool('fill');
      else if (k === 'i') setActiveTool('eyedropper');
      else if (k === 'l') setActiveTool('line');
      else if (k === 'r') setActiveTool('rect');
      else if (k === 'o') setActiveTool('ellipse');
      else if (k === 'v') setActiveTool('move');
      else if (k === 'h') setActiveTool('pan');
      else if (k === 'z') setActiveTool('zoom');
      else if (k === 'q') setMirrorMode((m) => (m === 'radial' ? 'none' : 'radial'));
      else if (k === 'm') setFlipViewX((v) => !v);
      else if (k === '1') setZoom(1);
      else if (k === 'x') {
        setFgColor(bgColor);
        setBgColor(fgColor);
      } else if (k === 'd') {
        setFgColor('#000000');
        setBgColor('#ffffff');
      } else if (k === '[') setBrushSize((s) => Math.max(1, Math.round(s) - 1));
      else if (k === ']') setBrushSize((s) => Math.min(32, Math.round(s) + 1));
      else if (k === '4') setRotationDeg((deg) => deg - 15);
      else if (k === '6') setRotationDeg((deg) => deg + 15);
      else if (k === '5') setRotationDeg(0);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    animSettings.endFrame,
    animSettings.startFrame,
    bgColor,
    fgColor,
    handleClearLayer,
    handleRedo,
    handleSaveLocal,
    handleUndo,
    view,
  ]);

  const cycleMirror = () => {
    const order: MirrorMode[] = ['none', 'horizontal', 'vertical', 'both', 'radial'];
    setMirrorMode(order[(order.indexOf(mirrorMode) + 1) % order.length]);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#232629] text-[#eff0f1]">
      {/* Authentic Desktop Menu Bar */}
      <MenuBar
        view={view}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        flipViewX={flipViewX}
        showGrid={showGrid}
        showRulers={showRulers}
        rightDockOpen={rightDockOpen}
        mirrorMode={mirrorMode}
        isPlaying={isPlaying}
        onionSkin={animSettings.onionSkin}
        timelineVisible={timelineVisible}
        onSetView={setView}
        onNew={() => setNewDocOpen(true)}
        onImport={() => fileInputRef.current?.click()}
        onSave={handleSaveLocal}
        onExport={() => setExportOpen(true)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearLayer={handleClearLayer}
        onFillLayerFg={handleFillLayerFg}
        onZoomIn={() => setZoom((z) => Math.min(32, +(z * 1.25).toFixed(2)))}
        onZoomOut={() => setZoom((z) => Math.max(0.25, +(z / 1.25).toFixed(2)))}
        onFitView={() => fitCanvasToViewport(docSize.width, docSize.height)}
        onActualSize={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        onToggleFlipX={() => setFlipViewX((v) => !v)}
        onToggleGrid={() => setShowGrid((v) => !v)}
        onToggleRulers={() => setShowRulers((v) => !v)}
        onRotateLeft={() => setRotationDeg((d) => d - 15)}
        onRotateRight={() => setRotationDeg((d) => d + 15)}
        onResetRotation={() => setRotationDeg(0)}
        onAddLayer={handleAddLayer}
        onDuplicateLayer={() => activeLayer && handleDuplicateLayer(activeLayer.id)}
        onMergeDown={() => activeLayer && handleMergeDown(activeLayer.id)}
        onFlattenAll={handleFlattenAll}
        onDeleteLayer={() => activeLayer && handleDeleteLayer(activeLayer.id)}
        onSetMirror={setMirrorMode}
        onToggleDock={() => setRightDockOpen((v) => !v)}
        onResetArtwork={() => {
          loadStarterScene();
          showToast('Reset to fresh blank canvas');
        }}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onPrevFrame={() => {
          setIsPlaying(false);
          setCurrentFrame((f) => (f <= animSettings.startFrame ? animSettings.endFrame : f - 1));
        }}
        onNextFrame={() => {
          setIsPlaying(false);
          setCurrentFrame((f) => (f >= animSettings.endFrame ? animSettings.startFrame : f + 1));
        }}
        onToggleOnionSkin={() =>
          setAnimSettings((prev) => ({ ...prev, onionSkin: !prev.onionSkin }))
        }
        onAddBlankKeyframe={handleAddBlankKeyframe}
        onDuplicateKeyframe={handleDuplicateKeyframe}
        onToggleTimeline={() => setTimelineVisible((v) => !v)}
      />

      {/* Hidden file input for Import Layer */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImportImage}
        className="hidden"
      />

      {/* Authentic Brushes & Stuff Top Toolbar */}
      <MainToolbar
        view={view}
        onSetView={setView}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNew={() => setNewDocOpen(true)}
        onImport={() => fileInputRef.current?.click()}
        onSave={handleSaveLocal}
        onExport={() => setExportOpen(true)}
        fgColor={fgColor}
        bgColor={bgColor}
        onSwapColors={() => {
          setFgColor(bgColor);
          setBgColor(fgColor);
        }}
        activeTool={activeTool}
        onToggleEraser={() => setActiveTool((t) => (t === 'eraser' ? 'brush' : 'eraser'))}
        alphaLock={activeLayer?.alphaLock ?? false}
        onToggleAlphaLock={() =>
          activeLayer && handleUpdateLayer(activeLayer.id, { alphaLock: !activeLayer.alphaLock })
        }
        activeBlendMode={(activeLayer?.blendMode ?? 'source-over') as BlendMode}
        onChangeBlendMode={(mode) =>
          activeLayer && handleUpdateLayer(activeLayer.id, { blendMode: mode })
        }
        opacity={opacity}
        onOpacityChange={setOpacity}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        flow={flow}
        onFlowChange={setFlow}
        mirrorMode={mirrorMode}
        onMirrorModeChange={setMirrorMode}
        onResetPreset={() => {
          setBrushSize(activePreset.defaultSize);
          setOpacity(activePreset.defaultOpacity);
          setFlow(activePreset.flow);
          showToast(`Reloaded ${activePreset.name}`);
        }}
        rightDockOpen={rightDockOpen}
        onToggleDock={() => setRightDockOpen((v) => !v)}
      />

      {/* Main Workspace */}
      {view === 'projects' ? (
        <ProjectsView
          projects={projects}
          activeProjectId={activeProjectId}
          onOpenProject={handleOpenProject}
          onCreateProject={handleCreateDocument}
          onOpenNewDialog={() => setNewDocOpen(true)}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onRenameProject={handleRenameProject}
          onOpenRepo={() => setView('repository')}
        />
      ) : view === 'studio' ? (
        <>
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Left Two-Column Toolbox */}
            <Toolbox
              activeTool={activeTool}
              mirrorMode={mirrorMode}
              onSelectTool={setActiveTool}
              onToggleRadialSymmetry={() =>
                setMirrorMode((m) => (m === 'radial' ? 'none' : 'radial'))
              }
            />

            {/* Center Column: Document Tabs + Rulers + Canvas + Bottom Timeline Docker */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#232629]">
              {/* Document Tab Bar */}
              <div className="flex h-[24px] shrink-0 items-center border-b border-[#1b1e21] bg-[#232629] px-1 text-[11px] select-none">
                <button
                  type="button"
                  onClick={() => setView('studio')}
                  className="flex h-full items-center gap-2 border-t-2 border-r border-t-[#3daee9] border-r-[#1b1e21] bg-[#31363b] px-3 font-medium text-[#eff0f1]"
                >
                  <span>{docTitle}</span>
                  <span className="font-mono text-[9.5px] text-[#9aa2aa]">
                    f{currentFrame} · {Math.round(zoom * 100)}%
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewDocOpen(true)}
                  title="New Animation Document"
                  className="flex h-full items-center gap-1 border-r border-[#1b1e21] px-2.5 text-[#9aa2aa] hover:bg-[#2d3237] hover:text-[#eff0f1]"
                >
                  <Plus className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  title={isPlaying ? 'Pause (P)' : 'Play Animation (P)'}
                  className={`ml-2 flex h-[18px] items-center gap-1 rounded-[2px] px-2 text-[10px] font-medium transition-colors ${
                    isPlaying
                      ? 'bg-[#3daee9] text-[#11151a]'
                      : 'text-[#b8c0c8] hover:bg-[#31363b] hover:text-[#eff0f1]'
                  }`}
                >
                  {isPlaying ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                  <span>{isPlaying ? 'Playing' : 'Preview'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('repository')}
                  className="ml-auto h-full px-2.5 text-[10.5px] text-[#9aa2aa] hover:bg-[#2d3237] hover:text-[#3daee9]"
                >
                  Source Repository
                </button>
              </div>

              {/* Rulers + Canvas Viewport */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                {showRulers && (
                  <div className="flex shrink-0">
                    <div className="h-[18px] w-[18px] shrink-0 border-r border-b border-[#1d2023] bg-[#26292d]" />
                    <HorizontalRuler
                      canvasWidth={docSize.width}
                      zoom={zoom}
                      pan={pan}
                      viewportWidth={viewportSize.width}
                      cursorCoords={cursorCoords}
                    />
                  </div>
                )}

                <div className="flex min-h-0 flex-1 overflow-hidden">
                  {showRulers && (
                    <VerticalRuler
                      canvasHeight={docSize.height}
                      zoom={zoom}
                      pan={pan}
                      viewportHeight={viewportSize.height}
                      cursorCoords={cursorCoords}
                    />
                  )}

                  <StudioCanvas
                    width={docSize.width}
                    height={docSize.height}
                    layers={layers}
                    activeLayerId={activeLayerId}
                    layerCanvasesRef={layerCanvasesRef}
                    renderTick={renderTick}
                    activeTool={activeTool}
                    activePreset={activePreset}
                    fgColor={fgColor}
                    brushSize={brushSize}
                    opacity={opacity}
                    flow={flow}
                    fillTolerance={fillTolerance}
                    mirrorMode={mirrorMode}
                    radialAxes={radialAxes}
                    flipViewX={flipViewX}
                    showGrid={showGrid}
                    rotationDeg={rotationDeg}
                    zoom={zoom}
                    pan={pan}
                    spaceHeld={spaceHeld}
                    channelFilter={channelFilter}
                    onionPrevCanvas={onionPrevCanvas}
                    onionNextCanvas={onionNextCanvas}
                    onBeforeMutateLayer={(layerId) => {
                      if (isPlaying) setIsPlaying(false);
                      return ensureEditableKeyframe(layerId);
                    }}
                    onPanChange={setPan}
                    onZoomChange={setZoom}
                    onSampleColor={(hex) => {
                      handleSelectColor(hex);
                      showToast(`Sampled ${hex.toUpperCase()}`);
                    }}
                    onMoveLayerOffset={handleMoveLayerOffset}
                    onCommitStroke={handleCommitStroke}
                    onOpenPopupPalette={(screenX, screenY) =>
                      setPopup({ open: true, screenX, screenY })
                    }
                    onCursorCoords={setCursorCoords}
                    onViewportResize={setViewportSize}
                    onCompositeReady={setOverviewUrl}
                    onBlockedAction={showToast}
                  />
                </div>
              </div>

              {/* Bottom Docked Animation Timeline with Rounded Frame Thumbnails */}
              {timelineVisible && (
                <AnimationTimeline
                  layers={layers}
                  activeLayerId={activeLayerId}
                  currentFrame={currentFrame}
                  isPlaying={isPlaying}
                  settings={animSettings}
                  collapsed={timelineCollapsed}
                  frameThumbnails={frameThumbnails}
                  onToggleCollapse={() => setTimelineCollapsed((c) => !c)}
                  onSelectFrame={(f) => {
                    setIsPlaying(false);
                    setCurrentFrame(f);
                  }}
                  onSelectCell={(layerId, frame) => {
                    setIsPlaying(false);
                    setActiveLayerId(layerId);
                    setCurrentFrame(frame);
                  }}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  onUpdateSettings={(patch) =>
                    setAnimSettings((prev) => ({ ...prev, ...patch }))
                  }
                  onToggleLayerVisibility={(id) => {
                    const target = layers.find((l) => l.id === id);
                    if (target) handleUpdateLayer(id, { visible: !target.visible });
                  }}
                  onAddBlankKeyframe={handleAddBlankKeyframe}
                  onDuplicateKeyframe={handleDuplicateKeyframe}
                  onDeleteKeyframe={handleDeleteKeyframe}
                />
              )}
            </div>

            {/* Right 3-Tier Stacked Qt-Tabbed Dockers Column */}
            {rightDockOpen && (
              <aside
                aria-label="Sorevex Dockers"
                className="flex w-[310px] shrink-0 flex-col overflow-hidden border-l border-[#1b1e21] bg-[#2a2e32]"
              >
                <ColorSelectorDock
                  fgColor={fgColor}
                  bgColor={bgColor}
                  recentColors={recentColors}
                  canvasWidth={docSize.width}
                  canvasHeight={docSize.height}
                  overviewCanvasUrl={overviewUrl}
                  zoom={zoom}
                  pan={pan}
                  onChangePan={setPan}
                  onChangeFg={handleSelectColor}
                  onSwapColors={() => {
                    setFgColor(bgColor);
                    setBgColor(fgColor);
                  }}
                />
                <LayersDock
                  layers={layers}
                  activeLayerId={activeLayerId}
                  history={history}
                  historyIndex={historyIndex}
                  channelFilter={channelFilter}
                  onToggleChannel={(ch) =>
                    setChannelFilter((prev) => ({ ...prev, [ch]: !prev[ch] }))
                  }
                  onSelectLayer={setActiveLayerId}
                  onAddLayer={handleAddLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onDuplicateLayer={handleDuplicateLayer}
                  onMoveLayer={handleMoveLayer}
                  onMergeDown={handleMergeDown}
                  onFlattenAll={handleFlattenAll}
                  onUpdateLayer={handleUpdateLayer}
                  onJumpHistory={restoreHistoryIndex}
                />
                <BrushPresetsDock
                  activePresetId={activePreset.id}
                  onSelectPreset={handleSelectPreset}
                  brushSize={brushSize}
                  onBrushSizeChange={setBrushSize}
                  opacity={opacity}
                  onOpacityChange={setOpacity}
                  flow={flow}
                  onFlowChange={setFlow}
                  fillTolerance={fillTolerance}
                  onFillToleranceChange={setFillTolerance}
                  mirrorMode={mirrorMode}
                  onMirrorModeChange={setMirrorMode}
                  radialAxes={radialAxes}
                  onRadialAxesChange={setRadialAxes}
                  flipViewX={flipViewX}
                  onToggleFlipViewX={() => setFlipViewX((v) => !v)}
                  showGrid={showGrid}
                  onToggleGrid={() => setShowGrid((v) => !v)}
                  fgColor={fgColor}
                  onChangeFg={handleSelectColor}
                />
              </aside>
            )}
          </div>

          {/* Authentic Bottom Status Bar */}
          <footer className="flex h-[24px] shrink-0 items-center justify-between gap-4 border-t border-[#1b1e21] bg-[#232629] px-2.5 text-[10.5px] text-[#aeb5bc] select-none">
            <div className="flex min-w-0 items-center gap-2.5 overflow-hidden whitespace-nowrap">
              <span className="truncate font-mono text-[10px]">
                RGB/Alpha (8-bit) sRGB-elle-V2
              </span>
              <span className="text-[#596169]">·</span>
              <span className="font-mono text-[10px] tabular-nums">
                {docSize.width} × {docSize.height} px
              </span>
              <span className="text-[#596169]">·</span>
              <span className="font-mono text-[10px] tabular-nums text-[#3daee9]">
                Frame {currentFrame}/{animSettings.endFrame} ({animSettings.fps} fps)
              </span>
              {cursorCoords && (
                <>
                  <span className="text-[#596169]">·</span>
                  <span className="font-mono text-[10px] tabular-nums text-[#dce2e8]">
                    {cursorCoords.x}, {cursorCoords.y}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFlipViewX((v) => !v)}
                title="Mirror View Horizontally (M)"
                className={`flex h-[18px] w-[18px] items-center justify-center rounded-[2px] ${
                  flipViewX ? 'bg-[#3daee9]/30 text-[#3daee9]' : 'text-[#9aa2aa] hover:text-[#eff0f1]'
                }`}
              >
                <FlipHorizontal2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.25, +(z / 1.25).toFixed(2)))}
                title="Zoom Out"
                className="text-[#9aa2aa] hover:text-[#eff0f1]"
              >
                <ZoomOut className="h-3 w-3" />
              </button>
              <input
                type="range"
                min={25}
                max={3200}
                value={Math.round(zoom * 100)}
                onChange={(e) => setZoom(Number(e.target.value) / 100)}
                aria-label="Canvas zoom"
                className="sv-slider w-24"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(32, +(z * 1.25).toFixed(2)))}
                title="Zoom In"
                className="text-[#9aa2aa] hover:text-[#eff0f1]"
              >
                <ZoomIn className="h-3 w-3" />
              </button>
              <span className="w-11 text-right font-mono text-[10px] tabular-nums text-[#dce2e8]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => fitCanvasToViewport(docSize.width, docSize.height)}
                title="Fit Canvas to View"
                className="flex h-[18px] w-[18px] items-center justify-center rounded-[2px] text-[#9aa2aa] hover:text-[#eff0f1]"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
            </div>
          </footer>
        </>
      ) : view === 'repository' ? (
        <RepositoryBrowser />
      ) : (
        <AboutView
          onOpenStudio={() => setView('studio')}
          onOpenRepo={() => setView('repository')}
        />
      )}

      {/* Radial Pop-up Palette */}
      <PopupPalette
        open={popup.open}
        screenX={popup.screenX}
        screenY={popup.screenY}
        fgColor={fgColor}
        recentColors={recentColors}
        activePresetId={activePreset.id}
        flipViewX={flipViewX}
        mirrorMode={mirrorMode}
        onSelectColor={handleSelectColor}
        onSelectPreset={handleSelectPreset}
        onToggleFlipViewX={() => setFlipViewX((v) => !v)}
        onCycleMirror={cycleMirror}
        onClose={() => setPopup((p) => ({ ...p, open: false }))}
      />

      {/* Modals */}
      <NewCanvasDialog
        open={newDocOpen}
        onClose={() => setNewDocOpen(false)}
        onCreate={handleCreateDocument}
      />
      <ExportDialog
        open={exportOpen}
        width={docSize.width}
        height={docSize.height}
        getFlattenedCanvas={getFlattenedCanvas}
        onClose={() => setExportOpen(false)}
      />

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-9 left-1/2 z-50 -translate-x-1/2 rounded-[2px] border border-[#4a5159] bg-[#2a2e32]/95 px-3.5 py-1.5 text-xs font-medium text-[#eff0f1] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
