import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface ExportDialogProps {
  open: boolean;
  width: number;
  height: number;
  getFlattenedCanvas: (format: 'image/png' | 'image/jpeg' | 'image/webp') => HTMLCanvasElement;
  onClose: () => void;
}

const SCALES = [1, 2, 4, 8, 16];

export function ExportDialog({
  open,
  width,
  height,
  getFlattenedCanvas,
  onClose,
}: ExportDialogProps) {
  const [filename, setFilename] = useState('sorevex-sprite');
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [scale, setScale] = useState<number>(8);
  const [quality, setQuality] = useState(0.92);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    const flat = getFlattenedCanvas(format);
    setPreviewUrl(flat.toDataURL(format, quality));
  }, [format, getFlattenedCanvas, open, quality]);

  if (!open) return null;

  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';
  const outW = width * scale;
  const outH = height * scale;

  const handleDownload = () => {
    const flat = getFlattenedCanvas(format);
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const oCtx = out.getContext('2d')!;
    oCtx.imageSmoothingEnabled = false;
    oCtx.drawImage(flat, 0, 0, outW, outH);
    const url = out.toDataURL(format, quality);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename.trim() || 'sorevex-sprite'}-${scale}x.${ext}`;
    a.click();
    onClose();
  };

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
        aria-labelledby="export-title"
      >
        <div className="flex items-center justify-between border-b border-[#363b42] px-5 py-3.5">
          <h2 id="export-title" className="text-sm font-semibold text-[#eff0f1]">
            Export Pixel Sprite
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="flex h-7 w-7 items-center justify-center rounded text-[#9aa1a9] hover:bg-[#34383e] hover:text-[#eff0f1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5 text-xs">
          <div className="canvas-checkerboard flex h-44 items-center justify-center overflow-hidden rounded border border-[#3a3f46]">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Export preview"
                className="pixelated h-full w-full object-contain"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[#9aa1a9]">Filename</span>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="h-8 rounded border border-[#3d4249] bg-[#1b1d20] px-2.5 text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[#9aa1a9]">Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                className="h-8 rounded border border-[#3d4249] bg-[#1b1d20] px-2 text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              >
                <option value="image/png">PNG (Lossless + Alpha)</option>
                <option value="image/jpeg">JPEG (Compact)</option>
                <option value="image/webp">WebP (Modern)</option>
              </select>
            </label>
          </div>

          <div>
            <div className="mb-1.5 text-[#9aa1a9]">Nearest-Neighbor Pixel Scale</div>
            <div className="grid grid-cols-5 gap-1.5">
              {SCALES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScale(s)}
                  className={`h-7 rounded border font-mono text-[11px] font-medium transition-colors ${
                    scale === s
                      ? 'border-[#3daee9] bg-[#3daee9]/20 text-[#eff0f1]'
                      : 'border-[#3a3f46] bg-[#1e2023] text-[#b8bec5] hover:border-[#4c525c]'
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>

          {format !== 'image/png' && (
            <label className="flex items-center gap-3">
              <span className="text-[#9aa1a9]">Quality</span>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="sv-slider flex-1"
              />
              <span className="w-10 text-right font-mono tabular-nums text-[#eff0f1]">
                {Math.round(quality * 100)}%
              </span>
            </label>
          )}

          <div className="flex items-center justify-between text-[11px] text-[#8f969e]">
            <span>Scaled output dimensions</span>
            <span className="font-mono tabular-nums text-[#c5cbd1]">
              {outW} × {outH} px · .{ext.toUpperCase()}
            </span>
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
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded bg-[#3daee9] px-4 py-1.5 text-xs font-semibold text-[#11151a] transition-colors hover:bg-[#52b8ee]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download {scale}× .{ext.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
