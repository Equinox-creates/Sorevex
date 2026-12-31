import { useMemo, useState } from 'react';
import { FlipHorizontal2, Grid3x3, Search } from 'lucide-react';
import { BRUSH_PRESETS } from '../../data/brushPresets';
import { DEFAULT_PALETTES } from '../../data/defaultPalettes';
import { BrushCategory, BrushPreset, MirrorMode } from '../../types/studio';
import { renderBrushPreviewDataUrl } from '../../utils/painting';
import { SpinSlider } from '../ui/SpinSlider';

interface BrushPresetsDockProps {
  activePresetId: string;
  onSelectPreset: (preset: BrushPreset) => void;
  brushSize: number;
  onBrushSizeChange: (v: number) => void;
  opacity: number;
  onOpacityChange: (v: number) => void;
  flow: number;
  onFlowChange: (v: number) => void;
  fillTolerance: number;
  onFillToleranceChange: (v: number) => void;
  mirrorMode: MirrorMode;
  onMirrorModeChange: (m: MirrorMode) => void;
  radialAxes: number;
  onRadialAxesChange: (n: number) => void;
  flipViewX: boolean;
  onToggleFlipViewX: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  fgColor: string;
  onChangeFg: (hex: string) => void;
}

const CATEGORIES: BrushCategory[] = ['All', 'Pixel', 'Dither', 'Pattern', 'Shade', 'Erase'];

export function BrushPresetsDock({
  activePresetId,
  onSelectPreset,
  brushSize,
  onBrushSizeChange,
  opacity,
  onOpacityChange,
  flow,
  onFlowChange,
  fillTolerance,
  onFillToleranceChange,
  mirrorMode,
  onMirrorModeChange,
  radialAxes,
  onRadialAxesChange,
  flipViewX,
  onToggleFlipViewX,
  showGrid,
  onToggleGrid,
  fgColor,
  onChangeFg,
}: BrushPresetsDockProps) {
  const [tab, setTab] = useState<'presets' | 'options' | 'palette'>('presets');
  const [category, setCategory] = useState<BrushCategory>('All');
  const [query, setQuery] = useState('');
  const [paletteId, setPaletteId] = useState<string>(DEFAULT_PALETTES[0].id);

  const previews = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of BRUSH_PRESETS) {
      map[p.id] = renderBrushPreviewDataUrl(p);
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BRUSH_PRESETS.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, query]);

  const activePalette = DEFAULT_PALETTES.find((p) => p.id === paletteId) || DEFAULT_PALETTES[0];

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-[#2a2e32]">
      {/* Dock title bar */}
      <div className="flex h-[22px] shrink-0 items-center justify-between border-b border-[#1d2023] bg-[#31363b] px-2 text-[10.5px] font-semibold text-[#dce2e8]">
        <span>
          {tab === 'presets' ? 'Brush Presets' : tab === 'options' ? 'Tool Options' : 'Palette'}
        </span>
        <span className="font-mono text-[9.5px] font-normal tabular-nums text-[#8f979f]">
          {tab === 'presets' ? filtered.length : tab === 'palette' ? activePalette.colors.length : ''}
        </span>
      </div>

      {tab === 'presets' ? (
        <>
          {/* Tag dropdown + search */}
          <div className="flex shrink-0 items-center gap-1.5 border-b border-[#1d2023] bg-[#2e3237] px-2 py-1.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BrushCategory)}
              aria-label="Brush preset tag"
              className="h-[22px] w-[82px] shrink-0 rounded-[2px] border border-[#1d2023] bg-[#202326] px-1.5 text-[10.5px] text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-1.5 h-3 w-3 -translate-y-1/2 text-[#767e87]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search brush presets"
                className="h-[22px] w-full rounded-[2px] border border-[#1d2023] bg-[#202326] pr-1.5 pl-6 text-[10.5px] text-[#eff0f1] placeholder-[#6e767f] focus:border-[#3daee9] focus:outline-none"
              />
            </div>
          </div>

          {/* Square icon preset grid matching Krita 5.x Brush Presets docker */}
          <div className="grid min-h-0 flex-1 grid-cols-4 content-start gap-1 overflow-y-auto bg-[#232629] p-1.5">
            {filtered.map((preset) => {
              const active = preset.id === activePresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  title={`${preset.name} — ${preset.description}`}
                  className={`flex flex-col overflow-hidden rounded-[2px] border transition-colors ${
                    active
                      ? 'border-[#3daee9] bg-[#2d4557] ring-1 ring-[#3daee9]/60'
                      : 'border-[#383e45] bg-[#1d2023] hover:border-[#555e67]'
                  }`}
                >
                  <div className="flex h-[38px] w-full items-center justify-center bg-[#181a1c] px-0.5">
                    <img
                      src={previews[preset.id]}
                      alt={preset.name}
                      className="pixelated max-h-full max-w-full object-contain"
                    />
                  </div>
                  <span className="w-full truncate px-1 py-0.5 text-center text-[8.5px] leading-tight text-[#d0d5da]">
                    {preset.name}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-4 py-6 text-center text-[11px] text-[#838b94]">
                No matching presets.
              </div>
            )}
          </div>
        </>
      ) : tab === 'options' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#232629] p-2.5 text-[11px]">
          <SpinSlider
            label="Pixel Size"
            value={Math.round(brushSize)}
            min={1}
            max={32}
            suffix=" px"
            onChange={(v) => onBrushSizeChange(Math.round(v))}
            className="w-full"
          />
          <SpinSlider
            label="Opacity"
            value={Math.round(opacity * 100)}
            min={5}
            max={100}
            suffix="%"
            onChange={(v) => onOpacityChange(v / 100)}
            className="w-full"
          />
          <SpinSlider
            label="Flow"
            value={Math.round(flow * 100)}
            min={5}
            max={100}
            suffix="%"
            onChange={(v) => onFlowChange(v / 100)}
            className="w-full"
          />
          <SpinSlider
            label="Fill Tolerance"
            value={fillTolerance}
            min={0}
            max={120}
            onChange={onFillToleranceChange}
            className="w-full"
          />

          <div className="pt-1">
            <div className="mb-1 text-[10px] text-[#9da5ad]">Symmetry / Multibrush</div>
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'none', label: 'Off' },
                  { id: 'horizontal', label: 'H' },
                  { id: 'vertical', label: 'V' },
                  { id: 'both', label: '4x' },
                  { id: 'radial', label: 'Rad' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onMirrorModeChange(m.id)}
                  className={`h-[22px] rounded-[2px] border text-[10.5px] font-medium ${
                    mirrorMode === m.id
                      ? 'border-[#3daee9] bg-[#3daee9]/25 text-[#eff0f1]'
                      : 'border-[#3a4047] bg-[#2a2e32] text-[#b8c0c8] hover:border-[#4f5760]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mirrorMode === 'radial' && (
            <SpinSlider
              label="Radial Axes"
              value={radialAxes}
              min={3}
              max={16}
              onChange={onRadialAxesChange}
              className="w-full"
            />
          )}

          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={onToggleFlipViewX}
              className={`flex h-[24px] flex-1 items-center justify-center gap-1.5 rounded-[2px] border text-[10.5px] ${
                flipViewX
                  ? 'border-[#3daee9] bg-[#3daee9]/25 text-[#eff0f1]'
                  : 'border-[#3a4047] bg-[#2a2e32] text-[#c5ccd3]'
              }`}
            >
              <FlipHorizontal2 className="h-3 w-3" />
              <span>Mirror View</span>
            </button>
            <button
              type="button"
              onClick={onToggleGrid}
              className={`flex h-[24px] flex-1 items-center justify-center gap-1.5 rounded-[2px] border text-[10.5px] ${
                showGrid
                  ? 'border-[#3daee9] bg-[#3daee9]/25 text-[#eff0f1]'
                  : 'border-[#3a4047] bg-[#2a2e32] text-[#c5ccd3]'
              }`}
            >
              <Grid3x3 className="h-3 w-3" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#232629] p-2">
          <select
            value={paletteId}
            onChange={(e) => setPaletteId(e.target.value)}
            aria-label="Choose color palette"
            className="h-[22px] w-full rounded-[2px] border border-[#1d2023] bg-[#202326] px-1.5 text-[10.5px] text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
          >
            {DEFAULT_PALETTES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-6 gap-[2px]">
            {activePalette.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeFg(c)}
                title={c.toUpperCase()}
                className={`h-[24px] rounded-[1px] border ${
                  fgColor.toLowerCase() === c.toLowerCase()
                    ? 'border-[#3daee9] ring-1 ring-[#3daee9]'
                    : 'border-[#16181a]'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Qt-style bottom dock tabs */}
      <div className="flex h-[22px] shrink-0 border-t border-[#1d2023] bg-[#232629] text-[10.5px]">
        {(
          [
            { id: 'presets', label: 'Brush Presets' },
            { id: 'options', label: 'Tool Options' },
            { id: 'palette', label: 'Palette' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 border-r border-[#1d2023] last:border-r-0 transition-colors ${
              tab === t.id
                ? 'border-t-2 border-t-[#3daee9] bg-[#31363b] font-semibold text-[#eff0f1]'
                : 'text-[#9aa2aa] hover:bg-[#2a2e32] hover:text-[#dfe3e7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </section>
  );
}
