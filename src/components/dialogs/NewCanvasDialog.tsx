import { useState } from 'react';
import { X } from 'lucide-react';

interface NewCanvasDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (opts: { width: number; height: number; background: string | 'transparent' }) => void;
}

const PRESETS = [
  { label: 'Icon 16×16', width: 16, height: 16 },
  { label: 'Sprite 32×32', width: 32, height: 32 },
  { label: 'Character 64×64', width: 64, height: 64 },
  { label: 'Scene 128×128', width: 128, height: 128 },
  { label: 'Tilemap 256×256', width: 256, height: 256 },
  { label: 'Retro 16:9', width: 320, height: 180 },
];

const BG_OPTIONS: { value: string | 'transparent'; label: string }[] = [
  { value: '#ffffff', label: 'White' },
  { value: '#1a1c2c', label: 'Night' },
  { value: '#9bbc0f', label: 'LCD Green' },
  { value: 'transparent', label: 'Transparent' },
];

export function NewCanvasDialog({ open, onClose, onCreate }: NewCanvasDialogProps) {
  const [width, setWidth] = useState(64);
  const [height, setHeight] = useState(64);
  const [background, setBackground] = useState<string | 'transparent'>('#ffffff');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#3d4249] bg-[#25282c] shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-canvas-title"
      >
        <div className="flex items-center justify-between border-b border-[#363b42] px-5 py-3.5">
          <h2 id="new-canvas-title" className="text-sm font-semibold text-[#eff0f1]">
            New Pixel Sprite Canvas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 items-center justify-center rounded text-[#9aa1a9] hover:bg-[#34383e] hover:text-[#eff0f1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5 text-xs">
          <div>
            <div className="mb-2 font-medium text-[#b8bec5]">Pixel Art Presets</div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => {
                const selected = p.width === width && p.height === height;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setWidth(p.width);
                      setHeight(p.height);
                    }}
                    className={`rounded border px-3 py-2 text-left transition-colors ${
                      selected
                        ? 'border-[#3daee9] bg-[#3daee9]/15 text-[#eff0f1]'
                        : 'border-[#3a3f46] bg-[#1e2023] text-[#c5cbd1] hover:border-[#4c525c]'
                    }`}
                  >
                    <div className="font-medium">{p.label}</div>
                    <div className="font-mono text-[10px] tabular-nums text-[#8f969e]">
                      {p.width} × {p.height} px
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[#9aa1a9]">Width (px)</span>
              <input
                type="number"
                min={8}
                max={1024}
                value={width}
                onChange={(e) => setWidth(Math.max(8, Math.min(1024, Math.round(Number(e.target.value) || 64))))}
                className="h-8 rounded border border-[#3d4249] bg-[#1b1d20] px-2.5 font-mono tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[#9aa1a9]">Height (px)</span>
              <input
                type="number"
                min={8}
                max={1024}
                value={height}
                onChange={(e) => setHeight(Math.max(8, Math.min(1024, Math.round(Number(e.target.value) || 64))))}
                className="h-8 rounded border border-[#3d4249] bg-[#1b1d20] px-2.5 font-mono tabular-nums text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              />
            </label>
          </div>

          <div>
            <div className="mb-2 font-medium text-[#b8bec5]">Background</div>
            <div className="grid grid-cols-4 gap-2">
              {BG_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setBackground(opt.value)}
                  className={`flex flex-col items-center gap-1.5 rounded border p-2 text-[10px] transition-colors ${
                    background === opt.value
                      ? 'border-[#3daee9] bg-[#3daee9]/15 text-[#eff0f1]'
                      : 'border-[#3a3f46] bg-[#1e2023] text-[#a6acb3] hover:border-[#4e545e]'
                  }`}
                >
                  <span
                    className={`h-6 w-full rounded-[2px] border border-[#141618] ${
                      opt.value === 'transparent' ? 'canvas-checkerboard-sm' : ''
                    }`}
                    style={opt.value === 'transparent' ? undefined : { backgroundColor: opt.value }}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#363b42] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded px-3.5 py-1.5 text-xs font-medium text-[#b8bec5] hover:bg-[#34383e] hover:text-[#eff0f1]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onCreate({ width, height, background });
              onClose();
            }}
            className="rounded bg-[#3daee9] px-4 py-1.5 text-xs font-semibold text-[#11151a] transition-colors hover:bg-[#52b8ee]"
          >
            Create Sprite
          </button>
        </div>
      </div>
    </div>
  );
}
