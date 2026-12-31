import {
  Download,
  Eraser,
  FilePlus2,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import { BLEND_MODE_OPTIONS, BlendMode, MirrorMode, ToolId, WorkspaceView } from '../../types/studio';
import { SpinSlider } from '../ui/SpinSlider';

interface MainToolbarProps {
  view: WorkspaceView;
  onSetView: (v: WorkspaceView) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
  onImport: () => void;
  onSave: () => void;
  onExport: () => void;
  fgColor: string;
  bgColor: string;
  onSwapColors: () => void;
  activeTool: ToolId;
  onToggleEraser: () => void;
  alphaLock: boolean;
  onToggleAlphaLock: () => void;
  activeBlendMode: BlendMode;
  onChangeBlendMode: (mode: BlendMode) => void;
  opacity: number;
  onOpacityChange: (v: number) => void;
  brushSize: number;
  onBrushSizeChange: (v: number) => void;
  flow: number;
  onFlowChange: (v: number) => void;
  mirrorMode: MirrorMode;
  onMirrorModeChange: (m: MirrorMode) => void;
  onResetPreset: () => void;
  rightDockOpen: boolean;
  onToggleDock: () => void;
}

export function MainToolbar({
  view,
  onSetView,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNew,
  onImport,
  onSave,
  onExport,
  fgColor,
  bgColor,
  onSwapColors,
  activeTool,
  onToggleEraser,
  alphaLock,
  onToggleAlphaLock,
  activeBlendMode,
  onChangeBlendMode,
  opacity,
  onOpacityChange,
  brushSize,
  onBrushSizeChange,
  flow,
  onFlowChange,
  mirrorMode,
  onMirrorModeChange,
  onResetPreset,
  rightDockOpen,
  onToggleDock,
}: MainToolbarProps) {
  const mirrorH = mirrorMode === 'horizontal' || mirrorMode === 'both';
  const mirrorV = mirrorMode === 'vertical' || mirrorMode === 'both';

  const toggleMirrorH = () => {
    if (mirrorMode === 'none') onMirrorModeChange('horizontal');
    else if (mirrorMode === 'horizontal') onMirrorModeChange('none');
    else if (mirrorMode === 'vertical') onMirrorModeChange('both');
    else if (mirrorMode === 'both') onMirrorModeChange('vertical');
    else onMirrorModeChange('horizontal');
  };

  const toggleMirrorV = () => {
    if (mirrorMode === 'none') onMirrorModeChange('vertical');
    else if (mirrorMode === 'vertical') onMirrorModeChange('none');
    else if (mirrorMode === 'horizontal') onMirrorModeChange('both');
    else if (mirrorMode === 'both') onMirrorModeChange('horizontal');
    else onMirrorModeChange('vertical');
  };

  const iconBtn = (active = false) =>
    `flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
      active
        ? 'border-[#3daee9] bg-[#3daee9]/25 text-[#eff0f1]'
        : 'border-transparent text-[#d0d5da] hover:border-[#4b525a] hover:bg-[#3c4248]'
    }`;

  return (
    <div className="flex h-[36px] shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[#1b1e21] bg-[#31363b] px-2 select-none">
      {/* Left: File + Undo/Redo + Brushes & Stuff Toolbar */}
      <div className="flex items-center gap-1 shrink-0">
        <button type="button" onClick={onNew} title="New Document" aria-label="New Document" className={iconBtn()}>
          <FilePlus2 className="h-[15px] w-[15px]" />
        </button>
        <button type="button" onClick={onImport} title="Open / Import Layer Image" aria-label="Import Image" className={iconBtn()}>
          <FolderOpen className="h-[15px] w-[15px]" />
        </button>
        <button type="button" onClick={onSave} title="Save to Browser (Ctrl+S)" aria-label="Save" className={iconBtn()}>
          <Save className="h-[15px] w-[15px]" />
        </button>
        <button type="button" onClick={onExport} title="Export Artwork (Ctrl+E)" aria-label="Export" className={iconBtn()}>
          <Download className="h-[15px] w-[15px]" />
        </button>

        <div className="mx-1 h-5 w-px bg-[#444a52]" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[2px] text-[#d0d5da] hover:bg-[#3c4248] disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-[15px] w-[15px]" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[2px] text-[#d0d5da] hover:bg-[#3c4248] disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-[15px] w-[15px]" />
        </button>

        <div className="mx-1 h-5 w-px bg-[#444a52]" />

        {/* FG / BG Swatch Pair */}
        <button
          type="button"
          onClick={onSwapColors}
          title="Swap Foreground / Background color (X)"
          aria-label="Swap foreground and background color"
          className="relative mr-1 h-[24px] w-[26px] shrink-0"
        >
          <span
            className="absolute right-0 bottom-0 h-[14px] w-[14px] rounded-[1px] border border-[#181a1c] ring-1 ring-[#606770]"
            style={{ backgroundColor: bgColor }}
          />
          <span
            className="absolute top-0 left-0 h-[15px] w-[15px] rounded-[1px] border border-[#eff0f1]/85 shadow"
            style={{ backgroundColor: fgColor }}
          />
        </button>

        {/* Active Layer Blending Mode */}
        <select
          value={activeBlendMode}
          onChange={(e) => onChangeBlendMode(e.target.value as BlendMode)}
          title="Active layer blending mode"
          aria-label="Layer blending mode"
          className="h-[23px] w-[108px] rounded-[2px] border border-[#1d2023] bg-[#202326] px-1.5 text-[11px] text-[#e4e8ec] focus:border-[#3daee9] focus:outline-none"
        >
          {BLEND_MODE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Set Eraser Mode */}
        <button
          type="button"
          onClick={onToggleEraser}
          title="Set Eraser Mode (E)"
          aria-label="Eraser mode"
          aria-pressed={activeTool === 'eraser'}
          className={iconBtn(activeTool === 'eraser')}
        >
          <Eraser className="h-[15px] w-[15px]" />
        </button>

        {/* Preserve Alpha */}
        <button
          type="button"
          onClick={onToggleAlphaLock}
          title="Preserve Alpha on active layer"
          aria-label="Preserve Alpha"
          aria-pressed={alphaLock}
          className={`flex h-[24px] items-center rounded-[2px] border px-1.5 font-mono text-[10px] font-semibold transition-colors ${
            alphaLock
              ? 'border-[#3daee9] bg-[#3daee9]/25 text-[#3daee9]'
              : 'border-[#444b52] bg-[#25292d] text-[#a9b1b9] hover:text-[#eff0f1]'
          }`}
        >
          α
        </button>

        {/* Reload Preset */}
        <button
          type="button"
          onClick={onResetPreset}
          title="Reload brush preset defaults"
          aria-label="Reload brush preset"
          className={iconBtn()}
        >
          <RotateCcw className="h-[14px] w-[14px]" />
        </button>

        <div className="mx-1 h-5 w-px bg-[#444a52]" />

        {/* Classic Krita flat horizontal SpinSlider bars */}
        <SpinSlider
          label="Opacity"
          value={Math.round(opacity * 100)}
          min={5}
          max={100}
          suffix="%"
          onChange={(v) => onOpacityChange(v / 100)}
          className="w-[126px]"
        />
        <SpinSlider
          label="Size"
          value={Math.round(brushSize)}
          min={1}
          max={32}
          suffix=" px"
          onChange={(v) => onBrushSizeChange(Math.round(v))}
          className="w-[122px]"
        />
        <SpinSlider
          label="Flow"
          value={Math.round(flow * 100)}
          min={5}
          max={100}
          suffix="%"
          onChange={(v) => onFlowChange(v / 100)}
          className="hidden xl:flex w-[108px]"
        />

        <div className="mx-1 h-5 w-px bg-[#444a52]" />

        {/* Mirror Horizontal / Vertical Icons */}
        <button
          type="button"
          onClick={toggleMirrorH}
          title="Horizontal Mirror Tool"
          aria-label="Horizontal mirror"
          aria-pressed={mirrorH}
          className={iconBtn(mirrorH)}
        >
          <FlipHorizontal2 className="h-[15px] w-[15px]" />
        </button>
        <button
          type="button"
          onClick={toggleMirrorV}
          title="Vertical Mirror Tool"
          aria-label="Vertical mirror"
          aria-pressed={mirrorV}
          className={iconBtn(mirrorV)}
        >
          <FlipVertical2 className="h-[15px] w-[15px]" />
        </button>
      </div>

      {/* Right: Workspace switcher (Studio / Repository / About) & Dock toggle */}
      <div className="flex items-center gap-1 shrink-0">
        <div className="flex items-center gap-0.5 rounded-md border border-[#1d2023] bg-[#202326] p-[2px]">
          {(
            [
              { id: 'projects', label: 'Projects' },
              { id: 'studio', label: 'Studio' },
              { id: 'repository', label: 'Repo' },
              { id: 'about', label: 'Info' },
            ] as const
          ).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onSetView(w.id)}
              className={`rounded-[4px] px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                view === w.id
                  ? 'bg-[#3daee9] text-[#11151a]'
                  : 'text-[#a5adb5] hover:text-[#eff0f1]'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
        {view === 'studio' && (
          <button
            type="button"
            onClick={onToggleDock}
            title={rightDockOpen ? 'Hide right dockers' : 'Show right dockers'}
            aria-label={rightDockOpen ? 'Hide right dockers' : 'Show right dockers'}
            className={iconBtn()}
          >
            {rightDockOpen ? (
              <PanelRightClose className="h-[15px] w-[15px]" />
            ) : (
              <PanelRightOpen className="h-[15px] w-[15px]" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
