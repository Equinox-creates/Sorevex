import React, { useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { AnimationSettings, Layer } from '../../types/studio';

interface AnimationTimelineProps {
  layers: Layer[];
  activeLayerId: string;
  currentFrame: number;
  isPlaying: boolean;
  settings: AnimationSettings;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectFrame: (frame: number) => void;
  onSelectCell: (layerId: string, frame: number) => void;
  onTogglePlay: () => void;
  onUpdateSettings: (patch: Partial<AnimationSettings>) => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onAddBlankKeyframe: () => void;
  onDuplicateKeyframe: () => void;
  onDeleteKeyframe: () => void;
}

const CELL_W = 28;
const MAX_VISIBLE_FRAMES = 48;

export function AnimationTimeline({
  layers,
  activeLayerId,
  currentFrame,
  isPlaying,
  settings,
  collapsed,
  onToggleCollapse,
  onSelectFrame,
  onSelectCell,
  onTogglePlay,
  onUpdateSettings,
  onToggleLayerVisibility,
  onAddBlankKeyframe,
  onDuplicateKeyframe,
  onDeleteKeyframe,
}: AnimationTimelineProps) {
  const scrubbingRef = useRef(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);

  const frameCount = Math.min(
    MAX_VISIBLE_FRAMES,
    Math.max(settings.endFrame + 1, 24)
  );
  const frameNumbers = Array.from({ length: frameCount }, (_, i) => i);
  const displayLayers = [...layers].reverse();

  const frameFromClientX = (clientX: number): number => {
    const el = rulerRef.current;
    if (!el) return currentFrame;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    const idx = Math.floor(x / CELL_W);
    return Math.max(0, Math.min(frameCount - 1, idx));
  };

  const activeLayer = layers.find((l) => l.id === activeLayerId);
  const hasKeyframeHere = activeLayer ? activeLayer.keyframes.includes(currentFrame) : false;

  const iconBtn = (active = false, disabled = false) =>
    `flex h-[22px] w-[24px] shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
      disabled
        ? 'border-transparent text-[#586068] opacity-50 cursor-not-allowed'
        : active
        ? 'border-[#3daee9] bg-[#3daee9]/28 text-[#eff0f1]'
        : 'border-transparent text-[#d0d5da] hover:border-[#4b525a] hover:bg-[#3c4248]'
    }`;

  return (
    <section
      aria-label="Animation Timeline"
      className="flex shrink-0 flex-col border-t border-[#16191c] bg-[#262a2e] select-none"
    >
      {/* Timeline Title & Transport Controls Bar */}
      <div className="flex h-[30px] shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[#1b1e21] bg-[#31363b] px-2">
        {/* Left: Collapse + Title + Transport */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand Animation Timeline' : 'Collapse Animation Timeline'}
            className="flex h-[22px] items-center gap-1 rounded-[2px] px-1.5 text-[11px] font-semibold text-[#dce2e8] hover:bg-[#3c4248]"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>Animation Timeline</span>
          </button>

          <div className="mx-1 h-4 w-px bg-[#444a52]" />

          <button
            type="button"
            onClick={() => onSelectFrame(settings.startFrame)}
            title="Jump to start frame"
            aria-label="First frame"
            className={iconBtn()}
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              onSelectFrame(
                currentFrame <= settings.startFrame ? settings.endFrame : currentFrame - 1
              )
            }
            title="Previous frame (,)"
            aria-label="Previous frame"
            className={iconBtn()}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause animation (P)' : 'Play animation (P)'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className={`flex h-[22px] items-center gap-1 rounded-[2px] border px-2 text-[10.5px] font-semibold transition-colors ${
              isPlaying
                ? 'border-[#3daee9] bg-[#3daee9] text-[#11151a]'
                : 'border-[#4a525a] bg-[#25292d] text-[#eff0f1] hover:border-[#3daee9]'
            }`}
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onSelectFrame(
                currentFrame >= settings.endFrame ? settings.startFrame : currentFrame + 1
              )
            }
            title="Next frame (.)"
            aria-label="Next frame"
            className={iconBtn()}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectFrame(settings.endFrame)}
            title="Jump to end frame"
            aria-label="Last frame"
            className={iconBtn()}
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ loop: !settings.loop })}
            title="Toggle loop playback"
            aria-label="Toggle loop"
            aria-pressed={settings.loop}
            className={iconBtn(settings.loop)}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-[#444a52]" />

          {/* Onion Skin toggle */}
          <button
            type="button"
            onClick={() => onUpdateSettings({ onionSkin: !settings.onionSkin })}
            title="Toggle Onion Skin (shows previous frame in red, next in green)"
            aria-pressed={settings.onionSkin}
            className={`flex h-[22px] items-center gap-1 rounded-[2px] border px-2 text-[10.5px] font-medium transition-colors ${
              settings.onionSkin
                ? 'border-[#3daee9] bg-[#3daee9]/22 text-[#3daee9]'
                : 'border-transparent text-[#c5cbd1] hover:border-[#4b525a] hover:bg-[#3c4248]'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span className="whitespace-nowrap">Onion Skin</span>
          </button>

          <div className="mx-1 h-4 w-px bg-[#444a52]" />

          {/* Keyframe actions */}
          <button
            type="button"
            onClick={onAddBlankKeyframe}
            title="Create blank keyframe at current frame"
            className="flex h-[22px] items-center gap-1 rounded-[2px] border border-transparent px-1.5 text-[10.5px] text-[#dce2e8] hover:border-[#4b525a] hover:bg-[#3c4248]"
          >
            <Plus className="h-3 w-3 text-[#3daee9]" />
            <span className="hidden xl:inline whitespace-nowrap">Blank Frame</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateKeyframe}
            title="Duplicate current frame to next keyframe"
            className="flex h-[22px] items-center gap-1 rounded-[2px] border border-transparent px-1.5 text-[10.5px] text-[#dce2e8] hover:border-[#4b525a] hover:bg-[#3c4248]"
          >
            <CopyPlus className="h-3 w-3" />
            <span className="hidden xl:inline whitespace-nowrap">Duplicate</span>
          </button>
          <button
            type="button"
            onClick={onDeleteKeyframe}
            disabled={!hasKeyframeHere || (activeLayer?.keyframes.length ?? 0) <= 1}
            title="Remove keyframe at current frame"
            aria-label="Remove keyframe"
            className={iconBtn(false, !hasKeyframeHere || (activeLayer?.keyframes.length ?? 0) <= 1)}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>

        {/* Right: Current Frame / Range / FPS controls */}
        <div className="flex items-center gap-2 text-[10.5px] shrink-0">
          <div className="flex items-center gap-1 font-mono tabular-nums text-[#eff0f1]">
            <span className="font-sans text-[#9aa2aa]">Frame</span>
            <span className="w-6 rounded-[2px] border border-[#1d2023] bg-[#1f2225] py-0.5 text-center">
              {currentFrame}
            </span>
          </div>

          <label className="flex items-center gap-1">
            <span className="text-[#9aa2aa]">Start</span>
            <input
              type="number"
              min={0}
              max={settings.endFrame}
              value={settings.startFrame}
              onChange={(e) => {
                const v = Math.max(0, Math.min(settings.endFrame, Number(e.target.value) || 0));
                onUpdateSettings({ startFrame: v });
              }}
              className="h-[20px] w-11 rounded-[2px] border border-[#1d2023] bg-[#1f2225] px-1 text-center font-mono tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-1">
            <span className="text-[#9aa2aa]">End</span>
            <input
              type="number"
              min={settings.startFrame + 1}
              max={MAX_VISIBLE_FRAMES - 1}
              value={settings.endFrame}
              onChange={(e) => {
                const v = Math.max(
                  settings.startFrame + 1,
                  Math.min(MAX_VISIBLE_FRAMES - 1, Number(e.target.value) || 11)
                );
                onUpdateSettings({ endFrame: v });
              }}
              className="h-[20px] w-11 rounded-[2px] border border-[#1d2023] bg-[#1f2225] px-1 text-center font-mono tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-1">
            <span className="text-[#9aa2aa]">FPS</span>
            <input
              type="number"
              min={1}
              max={30}
              value={settings.fps}
              onChange={(e) => {
                const v = Math.max(1, Math.min(30, Number(e.target.value) || 12));
                onUpdateSettings({ fps: v });
              }}
              className="h-[20px] w-11 rounded-[2px] border border-[#1d2023] bg-[#1f2225] px-1 text-center font-mono tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Collapsible Exposure Sheet Grid */}
      {!collapsed && (
        <div className="flex max-h-[146px] min-h-[104px] overflow-hidden bg-[#232629]">
          {/* Left Layer Track Headers */}
          <div className="flex w-[166px] shrink-0 flex-col border-r border-[#1b1e21] bg-[#2a2e32]">
            <div className="flex h-[22px] shrink-0 items-center justify-between border-b border-[#1b1e21] px-2 text-[10px] font-medium text-[#8f979f]">
              <span>Layer</span>
              <span className="font-mono">{settings.fps} fps</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-hidden divide-y divide-[#1e2124]">
              {displayLayers.map((layer) => {
                const active = layer.id === activeLayerId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => onSelectCell(layer.id, currentFrame)}
                    className={`flex h-[24px] cursor-pointer items-center gap-1.5 px-2 text-[11px] transition-colors ${
                      active
                        ? 'bg-[#2a4b61] font-medium text-[#eff0f1]'
                        : 'text-[#c5cbd1] hover:bg-[#32373d]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLayerVisibility(layer.id);
                      }}
                      title={layer.visible ? 'Hide layer' : 'Show layer'}
                      className={layer.visible ? 'text-[#cfd4d9]' : 'text-[#626a73]'}
                    >
                      {layer.visible ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                    </button>
                    <span className="truncate">{layer.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Scrollable Frame Grid */}
          <div
            ref={rulerRef}
            className="min-w-0 flex-1 overflow-x-auto overflow-y-auto"
          >
            <div className="relative" style={{ width: frameCount * CELL_W }}>
              {/* Top Frame Number Ruler (scrubbable playhead!) */}
              <div
                onPointerDown={(e) => {
                  scrubbingRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSelectFrame(frameFromClientX(e.clientX));
                }}
                onPointerMove={(e) => {
                  if (!scrubbingRef.current) return;
                  onSelectFrame(frameFromClientX(e.clientX));
                }}
                onPointerUp={() => {
                  scrubbingRef.current = false;
                }}
                className="flex h-[22px] cursor-ew-resize border-b border-[#1b1e21] bg-[#26292d]"
              >
                {frameNumbers.map((f) => {
                  const inRange = f >= settings.startFrame && f <= settings.endFrame;
                  const isCurrent = f === currentFrame;
                  return (
                    <div
                      key={`rh-${f}`}
                      style={{ width: CELL_W }}
                      className={`relative flex shrink-0 items-center justify-center border-r border-[#1f2226] font-mono text-[9.5px] tabular-nums ${
                        isCurrent
                          ? 'bg-[#3daee9] font-semibold text-[#11151a]'
                          : inRange
                          ? 'bg-[#2c3137] text-[#c5cbd1]'
                          : 'bg-[#202326] text-[#606770]'
                      }`}
                    >
                      {f}
                    </div>
                  );
                })}
              </div>

              {/* Layer Rows */}
              <div className="divide-y divide-[#1e2124]">
                {displayLayers.map((layer) => {
                  const isActiveRow = layer.id === activeLayerId;
                  const kfSet = new Set(layer.keyframes);
                  const firstKf = layer.keyframes.length ? layer.keyframes[0] : Infinity;

                  return (
                    <div key={`row-${layer.id}`} className="flex h-[24px]">
                      {frameNumbers.map((f) => {
                        const isKf = kfSet.has(f);
                        const isHeld = !isKf && f > firstKf && f <= settings.endFrame;
                        const inRange = f >= settings.startFrame && f <= settings.endFrame;
                        const isCurrentCol = f === currentFrame;
                        const isSelectedCell = isActiveRow && isCurrentCol;

                        return (
                          <button
                            key={`${layer.id}-${f}`}
                            type="button"
                            onClick={() => onSelectCell(layer.id, f)}
                            title={`${layer.name} · Frame ${f}${isKf ? ' (Keyframe)' : isHeld ? ' (Hold)' : ''}`}
                            style={{ width: CELL_W }}
                            className={`relative flex h-full shrink-0 items-center justify-center border-r border-[#1d2023] transition-colors ${
                              isSelectedCell
                                ? 'bg-[#3daee9]/35 ring-1 ring-inset ring-[#3daee9]'
                                : isCurrentCol
                                ? 'bg-[#3daee9]/14'
                                : isKf
                                ? 'bg-[#2c4658]'
                                : !inRange
                                ? 'bg-[#1e2023]'
                                : isActiveRow
                                ? 'bg-[#282d32] hover:bg-[#31373e]'
                                : 'bg-[#232629] hover:bg-[#2c3137]'
                            }`}
                          >
                            {isKf ? (
                              <span className="h-[8px] w-[8px] rounded-full bg-[#3daee9] shadow-[0_0_0_1px_#14222c]" />
                            ) : isHeld ? (
                              <span className="h-[2px] w-full bg-[#3daee9]/30" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Continuous Vertical Playhead Line */}
              <div
                className="pointer-events-none absolute top-[22px] bottom-0 w-[1.5px] bg-[#3daee9]/80"
                style={{ left: currentFrame * CELL_W + CELL_W / 2 - 0.75 }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
