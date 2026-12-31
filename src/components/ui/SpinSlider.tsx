import React, { useRef, useState } from 'react';

interface SpinSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  decimals?: number;
  onChange: (value: number) => void;
  className?: string;
}

/**
 * Authentic flat Breeze Dark horizontal fill-bar slider spinbox
 * matching the classic KisSliderSpinBox control.
 */
export function SpinSlider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  decimals = 0,
  onChange,
  className = 'w-32',
}: SpinSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(0.0001, max - min)));

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const raw = min + frac * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChange(Number(Math.max(min, Math.min(max, snapped)).toFixed(decimals)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing || e.button !== 0) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const commitDraft = () => {
    const parsed = parseFloat(draft);
    if (!Number.isNaN(parsed)) {
      onChange(Number(Math.max(min, Math.min(max, parsed)).toFixed(decimals)));
    }
    setEditing(false);
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => {
        setDraft(value.toFixed(decimals));
        setEditing(true);
      }}
      title={`${label}: drag horizontally to adjust or double-click to type`}
      className={`relative flex h-[22px] select-none items-center overflow-hidden rounded-[2px] border border-[#1d2023] bg-[#202326] text-[11px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)] cursor-ew-resize ${className}`}
    >
      {/* Flat Breeze blue progress fill */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 bg-[#2d6d91] transition-[width] duration-75"
        style={{ width: `${ratio * 100}%` }}
      />
      {/* Top highlight hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[#3daee9]/40"
        style={{ width: `${ratio * 100}%` }}
      />

      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitDraft();
            if (e.key === 'Escape') setEditing(false);
          }}
          className="relative z-10 h-full w-full bg-[#1a1d20] px-1.5 text-center font-mono text-[11px] tabular-nums text-[#eff0f1] focus:outline-none"
        />
      ) : (
        <div className="pointer-events-none relative z-10 flex w-full items-center justify-between gap-1 px-1.5 font-medium text-[#eff0f1] drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]">
          <span className="truncate text-[10.5px] text-[#dce2e8]">{label}:</span>
          <span className="font-mono text-[10.5px] tabular-nums">
            {value.toFixed(decimals)}
            {suffix}
          </span>
        </div>
      )}
    </div>
  );
}
