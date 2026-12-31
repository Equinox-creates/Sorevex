import React, { useMemo } from 'react';
import { FlipHorizontal2, X } from 'lucide-react';
import { BRUSH_PRESETS, FAVORITE_POPUP_BRUSH_IDS } from '../../data/brushPresets';
import { BrushPreset, MirrorMode } from '../../types/studio';
import { renderBrushPreviewDataUrl } from '../../utils/painting';

interface PopupPaletteProps {
  open: boolean;
  screenX: number;
  screenY: number;
  fgColor: string;
  recentColors: string[];
  activePresetId: string;
  flipViewX: boolean;
  mirrorMode: MirrorMode;
  onSelectColor: (hex: string) => void;
  onSelectPreset: (preset: BrushPreset) => void;
  onToggleFlipViewX: () => void;
  onCycleMirror: () => void;
  onClose: () => void;
}

const RADIUS = 104;
const SIZE = 276;

export function PopupPalette({
  open,
  screenX,
  screenY,
  fgColor,
  recentColors,
  activePresetId,
  flipViewX,
  mirrorMode,
  onSelectColor,
  onSelectPreset,
  onToggleFlipViewX,
  onCycleMirror,
  onClose,
}: PopupPaletteProps) {
  const favorites = useMemo(
    () =>
      FAVORITE_POPUP_BRUSH_IDS.map((id) => BRUSH_PRESETS.find((p) => p.id === id)).filter(
        Boolean
      ) as BrushPreset[],
    []
  );

  const previews = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of favorites) {
      map[p.id] = renderBrushPreviewDataUrl(p);
    }
    return map;
  }, [favorites]);

  if (!open) return null;

  // Keep palette and bottom color strip safely inside viewport
  const left = Math.max(12, Math.min(window.innerWidth - SIZE - 12, screenX - SIZE / 2));
  const top = Math.max(12, Math.min(window.innerHeight - SIZE - 54, screenY - SIZE / 2));

  const quickHueStops = [
    '#e56b6f',
    '#f4b860',
    '#f8e16c',
    '#57b894',
    '#3daee9',
    '#6c7ae0',
    '#b56576',
    '#eff0f1',
    '#748cab',
    '#1d2d44',
  ];

  return (
    <div
      className="fixed inset-0 z-50"
      onMouseDown={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        className="absolute select-none"
        style={{ left, top, width: SIZE, height: SIZE }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Subtle dark radial disc backdrop */}
        <div className="absolute inset-4 rounded-full border border-[#4c525c] bg-[#1e2024]/92 shadow-2xl backdrop-blur-md" />

        {/* Center active color & quick actions */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 rounded-full border border-[#3d4249] bg-[#26292d] p-4 shadow-inner">
            <div
              className="h-10 w-10 rounded-full border-2 border-[#eff0f1]/80 shadow"
              style={{ backgroundColor: fgColor }}
              title={fgColor.toUpperCase()}
            />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleFlipViewX}
                title="Flip view horizontally"
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] transition-colors ${
                  flipViewX
                    ? 'border-[#3daee9] bg-[#3daee9]/20 text-[#3daee9]'
                    : 'border-[#3d4249] bg-[#1c1e21] text-[#b8bec5] hover:text-[#eff0f1]'
                }`}
              >
                <FlipHorizontal2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={onCycleMirror}
                title="Cycle mirror symmetry"
                className={`flex h-6 px-2 items-center justify-center rounded-full border text-[10px] font-medium transition-colors ${
                  mirrorMode !== 'none'
                    ? 'border-[#3daee9] bg-[#3daee9]/20 text-[#3daee9]'
                    : 'border-[#3d4249] bg-[#1c1e21] text-[#b8bec5] hover:text-[#eff0f1]'
                }`}
              >
                {mirrorMode === 'none' ? 'Sym' : mirrorMode === 'horizontal' ? 'H' : mirrorMode === 'vertical' ? 'V' : mirrorMode === 'both' ? '4x' : 'Rad'}
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close Pop-up Palette"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#3d4249] bg-[#1c1e21] text-[#9aa1a9] hover:text-[#eff0f1]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Radial favorite brush preset buttons */}
        {favorites.map((preset, i) => {
          const angle = (i / favorites.length) * Math.PI * 2 - Math.PI / 2;
          const x = SIZE / 2 + Math.cos(angle) * RADIUS;
          const y = SIZE / 2 + Math.sin(angle) * RADIUS;
          const active = preset.id === activePresetId;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                onSelectPreset(preset);
                onClose();
              }}
              title={preset.name}
              style={{ left: x - 23, top: y - 23 }}
              className={`absolute flex h-[46px] w-[46px] flex-col items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-110 ${
                active
                  ? 'border-[#3daee9] bg-[#2a3b48] ring-2 ring-[#3daee9]/50'
                  : 'border-[#4a5059] bg-[#23262b] hover:border-[#3daee9]'
              }`}
            >
              <img
                src={previews[preset.id]}
                alt={preset.name}
                className="pixelated h-5 w-9 object-contain"
              />
              <span className="max-w-[40px] truncate text-[7.5px] leading-none text-[#c5cbd1]">
                {preset.name.replace(/^Pixel\s+/, '')}
              </span>
            </button>
          );
        })}

        {/* Bottom quick color arc */}
        <div
          className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#454b54] bg-[#23262b]/95 px-2.5 py-1.5 shadow-xl"
          style={{ top: SIZE + 6 }}
        >
          {(recentColors.length >= 6 ? recentColors.slice(0, 10) : quickHueStops).map((col, idx) => (
            <button
              key={`pop-${col}-${idx}`}
              type="button"
              onClick={() => {
                onSelectColor(col);
                onClose();
              }}
              title={col.toUpperCase()}
              className={`h-5 w-5 rounded-full border transition-transform hover:scale-125 ${
                fgColor.toLowerCase() === col.toLowerCase()
                  ? 'border-[#3daee9] ring-1 ring-[#3daee9]'
                  : 'border-[#16181a]'
              }`}
              style={{ backgroundColor: col }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
