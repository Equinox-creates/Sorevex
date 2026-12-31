import { useMemo } from 'react';

interface RulerOverlayProps {
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  pan: { x: number; y: number };
  viewportWidth: number;
  viewportHeight: number;
  cursorCoords: { x: number; y: number } | null;
}

function chooseStep(zoom: number): number {
  const targetPx = 75;
  const raw = targetPx / Math.max(0.05, zoom);
  const nice = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];
  for (const n of nice) {
    if (n >= raw) return n;
  }
  return 2000;
}

export function HorizontalRuler({
  canvasWidth,
  zoom,
  pan,
  viewportWidth,
  cursorCoords,
}: Pick<RulerOverlayProps, 'canvasWidth' | 'zoom' | 'pan' | 'viewportWidth' | 'cursorCoords'>) {
  const ticks = useMemo(() => {
    const step = chooseStep(zoom);
    const originX = viewportWidth / 2 + pan.x - (canvasWidth * zoom) / 2;
    const minCanvas = Math.floor((-originX) / zoom / step) * step - step;
    const maxCanvas = Math.ceil((viewportWidth - originX) / zoom / step) * step + step;
    const major: { pos: number; label: number }[] = [];
    const minor: number[] = [];

    for (let v = minCanvas; v <= maxCanvas; v += step) {
      const px = originX + v * zoom;
      if (px >= -20 && px <= viewportWidth + 20) {
        major.push({ pos: px, label: v });
      }
      const sub = step / 4;
      for (let s = 1; s < 4; s++) {
        const spx = originX + (v + s * sub) * zoom;
        if (spx >= 0 && spx <= viewportWidth) minor.push(spx);
      }
    }
    return { major, minor, originX };
  }, [canvasWidth, pan.x, viewportWidth, zoom]);

  const cursorX =
    cursorCoords !== null ? ticks.originX + cursorCoords.x * zoom : null;

  return (
    <div className="relative h-[18px] w-full overflow-hidden border-b border-[#1d2023] bg-[#26292d] select-none">
      {/* Minor ticks */}
      {ticks.minor.map((px, i) => (
        <div
          key={`m-${i}`}
          className="absolute bottom-0 h-[4px] w-px bg-[#525962]"
          style={{ left: Math.round(px) }}
        />
      ))}
      {/* Major ticks & labels */}
      {ticks.major.map((t) => (
        <div
          key={`M-${t.label}`}
          className="absolute top-0 bottom-0"
          style={{ left: Math.round(t.pos) }}
        >
          <div className="absolute bottom-0 h-[9px] w-px bg-[#7b838c]" />
          <span className="absolute top-[1px] left-[3px] font-mono text-[8.5px] leading-none tabular-nums text-[#9aa2aa]">
            {t.label}
          </span>
        </div>
      ))}
      {/* Live cursor tracker */}
      {cursorX !== null && cursorX >= 0 && cursorX <= viewportWidth && (
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#3daee9]"
          style={{ left: cursorX }}
        />
      )}
    </div>
  );
}

export function VerticalRuler({
  canvasHeight,
  zoom,
  pan,
  viewportHeight,
  cursorCoords,
}: Pick<RulerOverlayProps, 'canvasHeight' | 'zoom' | 'pan' | 'viewportHeight' | 'cursorCoords'>) {
  const ticks = useMemo(() => {
    const step = chooseStep(zoom);
    const originY = viewportHeight / 2 + pan.y - (canvasHeight * zoom) / 2;
    const minCanvas = Math.floor((-originY) / zoom / step) * step - step;
    const maxCanvas = Math.ceil((viewportHeight - originY) / zoom / step) * step + step;
    const major: { pos: number; label: number }[] = [];
    const minor: number[] = [];

    for (let v = minCanvas; v <= maxCanvas; v += step) {
      const py = originY + v * zoom;
      if (py >= -20 && py <= viewportHeight + 20) {
        major.push({ pos: py, label: v });
      }
      const sub = step / 4;
      for (let s = 1; s < 4; s++) {
        const spy = originY + (v + s * sub) * zoom;
        if (spy >= 0 && spy <= viewportHeight) minor.push(spy);
      }
    }
    return { major, minor, originY };
  }, [canvasHeight, pan.y, viewportHeight, zoom]);

  const cursorY =
    cursorCoords !== null ? ticks.originY + cursorCoords.y * zoom : null;

  return (
    <div className="relative h-full w-[18px] shrink-0 overflow-hidden border-r border-[#1d2023] bg-[#26292d] select-none">
      {ticks.minor.map((py, i) => (
        <div
          key={`m-${i}`}
          className="absolute right-0 h-px w-[4px] bg-[#525962]"
          style={{ top: Math.round(py) }}
        />
      ))}
      {ticks.major.map((t) => (
        <div
          key={`M-${t.label}`}
          className="absolute right-0 left-0"
          style={{ top: Math.round(t.pos) }}
        >
          <div className="absolute right-0 h-px w-[9px] bg-[#7b838c]" />
          <span
            className="absolute top-[3px] left-[2px] font-mono text-[8.5px] leading-none tabular-nums text-[#9aa2aa]"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {t.label}
          </span>
        </div>
      ))}
      {cursorY !== null && cursorY >= 0 && cursorY <= viewportHeight && (
        <div
          className="pointer-events-none absolute right-0 left-0 h-px bg-[#3daee9]"
          style={{ top: cursorY }}
        />
      )}
    </div>
  );
}
