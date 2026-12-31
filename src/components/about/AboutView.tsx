import { Brush, Compass, Cpu, ExternalLink, Keyboard, Layers, Palette } from 'lucide-react';
import snapshotRaw from '../../data/kritaRepoSnapshot.json';
import { RepoSnapshot } from '../../types/studio';

const snapshot = snapshotRaw as unknown as RepoSnapshot;

interface AboutViewProps {
  onOpenStudio: () => void;
  onOpenRepo: () => void;
}

const FEATURES = [
  {
    icon: Brush,
    title: 'Pixel Art Brush & Dither Bundle',
    source: 'krita/data/patterns/',
    detail:
      '27 crisp zero-anti-alias presets: 1×1 pixel-perfect pencil (L-corner cleanup), square/round/diamond/cross/isometric 2:1 tips, world-space Krita DITH_* ordered dithers, Cross01/halftone patterns, pixel spray, shading ink, and pixel/dither erasers.',
  },
  {
    icon: Layers,
    title: 'Multi-Layer & Channel Stack',
    source: 'libs/image/',
    detail:
      '16 blend modes, flat Breeze opacity sliders, visibility, lock, alpha lock, rename, duplicate, reorder, merge down, flatten, RGB channel previews, and undo history.',
  },
  {
    icon: Palette,
    title: 'Pixel Palettes & Color Selector',
    source: 'plugins/dockers/advancedcolorselector/',
    detail:
      'Sweetie 16, PICO-8, Game Boy, Retro Console, and Cyber Dusk palettes paired with rotating HSV hue ring, SV triangle, Overview navigator, and right-click radial Pop-up Palette.',
  },
  {
    icon: Compass,
    title: 'Sprite Animation & Pixel Grid',
    source: 'libs/ui/tool/',
    detail:
      'Opens directly onto a fresh blank 64×64 sprite canvas with 1×1 / 8×8 pixel grid, snap-to-pixel cursor, Bresenham pixel shapes, bottom Animation Timeline, onion skinning, and nearest-neighbor 1×–16× export.',
  },
];

const NATIVE_ONLY = [
  'Native Qt/C++ rendering engine, OpenGL/Vulkan hardware canvas & AVX SIMD tile pipelines',
  'CMYK / LAB / 16-bit & 32-bit float HDR color management via OpenColorIO & LittleCMS',
  'Frame-by-frame raster animation timeline, audio scrub, and FFmpeg video export',
  'Python scripting plugin runtime, native .KRA/PSD/ORA multi-channel decoders, and Wacom tilt drivers',
];

export function AboutView({ onOpenStudio, onOpenRepo }: AboutViewProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#232629]">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-10">
        <section className="flex flex-col gap-4 border-b border-[#3a4047] pb-8">
          <div className="text-xs font-medium text-[#3daee9]">
            Sorevex · Reference Source: {snapshot.meta.full_name}
          </div>
          <h1
            className="max-w-3xl text-3xl font-bold tracking-tight text-[#eff0f1]"
            style={{ textWrap: 'balance' }}
          >
            Sorevex desktop-style digital painting workspace
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#a8afb7]">
            Sorevex reproduces the classic Breeze Dark desktop painting layout — menu bar, main
            brushes toolbar, two-column toolbox, pixel rulers, stacked tabbed dockers, triangle
            color selector, and radial pop-up palette — directly in your browser. Because the
            upstream {snapshot.meta.full_name} codebase is a native C++/Qt desktop binary, it
            cannot execute directly in a web browser, but its full source tree is browsable in the
            Repository view.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenStudio}
              className="rounded-[2px] bg-[#3daee9] px-4 py-2 text-xs font-semibold text-[#11151a] transition-colors hover:bg-[#52b8ee]"
            >
              Open Sorevex Canvas
            </button>
            <button
              type="button"
              onClick={onOpenRepo}
              className="rounded-[2px] border border-[#444b52] bg-[#31363b] px-4 py-2 text-xs font-medium text-[#dce0e5] transition-colors hover:border-[#3daee9]"
            >
              Browse {snapshot.meta.full_name}
            </button>
            <a
              href={snapshot.meta.html_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-medium text-[#9aa1a9] hover:text-[#3daee9]"
            >
              <span>Upstream GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className="text-lg font-semibold text-[#eff0f1]">Sorevex Workspace Capabilities</h2>
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col gap-2 border-t border-[#3a4047] pt-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#eff0f1]">
                      <Icon className="h-4 w-4 text-[#3daee9]" />
                      <span>{item.title}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[#838b94]">{item.source}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#a8afb7]">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-8 border-t border-[#3a4047] pt-8 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#eff0f1]">
              <Keyboard className="h-4 w-4 text-[#3daee9]" />
              <span>Essential Shortcuts</span>
            </h2>
            <div className="divide-y divide-[#31363b] text-xs">
              {[
                ['B / E / S / F', 'Brush, Eraser, Smudge, Fill Bucket'],
                ['I / Alt + Click', 'Sample Color from Canvas'],
                ['Right-Click', 'Open Radial Pop-up Palette'],
                ['[ / ]', 'Decrease / Increase Brush Size'],
                ['X / D', 'Swap / Reset FG & BG Colors'],
                ['M', 'Mirror Canvas View Horizontally'],
                ['4 / 5 / 6', 'Rotate Left, Reset, Rotate Right'],
                ['Space + Drag', 'Pan Canvas Smoothly'],
                ['Ctrl+Z / Shift+Z', 'Undo / Redo Stroke'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between py-2">
                  <span className="font-mono text-[11px] text-[#3daee9]">{key}</span>
                  <span className="text-[#c0c6cd]">{desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#eff0f1]">
              <Cpu className="h-4 w-4 text-[#9aa1a9]" />
              <span>Native-Only Subsystems</span>
            </h2>
            <p className="text-xs leading-relaxed text-[#9aa1a9]">
              Because browsers cannot execute compiled C++/Qt desktop binaries, these native desktop
              subsystems from {snapshot.meta.full_name} remain outside Sorevex:
            </p>
            <ul className="flex flex-col gap-2.5 pt-1 text-xs leading-relaxed text-[#b8bec5]">
              {NATIVE_ONLY.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#525a63]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
