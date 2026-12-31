import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Combine,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { BLEND_MODE_OPTIONS, BlendMode, HistoryEntry, Layer } from '../../types/studio';
import { SpinSlider } from '../ui/SpinSlider';

interface LayersDockProps {
  layers: Layer[];
  activeLayerId: string;
  history: HistoryEntry[];
  historyIndex: number;
  channelFilter: { r: boolean; g: boolean; b: boolean };
  onToggleChannel: (ch: 'r' | 'g' | 'b') => void;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDeleteLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onMergeDown: (id: string) => void;
  onFlattenAll: () => void;
  onUpdateLayer: (id: string, patch: Partial<Layer>) => void;
  onJumpHistory: (index: number) => void;
}

export function LayersDock({
  layers,
  activeLayerId,
  history,
  historyIndex,
  channelFilter,
  onToggleChannel,
  onSelectLayer,
  onAddLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onMoveLayer,
  onMergeDown,
  onFlattenAll,
  onUpdateLayer,
  onJumpHistory,
}: LayersDockProps) {
  const [tab, setTab] = useState<'layers' | 'channels' | 'history'>('layers');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  const activeLayer = layers.find((l) => l.id === activeLayerId) || layers[layers.length - 1];
  const displayLayers = [...layers].reverse();

  return (
    <section className="flex min-h-0 flex-1 flex-col border-b border-[#1b1e21] bg-[#2a2e32]">
      {/* Dock title bar */}
      <div className="flex h-[22px] shrink-0 items-center justify-between border-b border-[#1d2023] bg-[#31363b] px-2 text-[10.5px] font-semibold text-[#dce2e8]">
        <span>{tab === 'layers' ? 'Layers' : tab === 'channels' ? 'Channels' : 'Undo History'}</span>
        <span className="font-mono text-[9.5px] font-normal tabular-nums text-[#8f979f]">
          {tab === 'layers' ? layers.length : tab === 'history' ? `${historyIndex + 1}/${history.length}` : 'RGBA'}
        </span>
      </div>

      {tab === 'layers' ? (
        <>
          {/* Active layer Blend Mode + Flat Breeze Opacity SpinSlider */}
          {activeLayer && (
            <div className="flex shrink-0 items-center gap-1.5 border-b border-[#1d2023] bg-[#2e3237] px-2 py-1.5">
              <select
                value={activeLayer.blendMode}
                onChange={(e) =>
                  onUpdateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode })
                }
                aria-label="Layer blend mode"
                className="h-[22px] w-[108px] shrink-0 rounded-[2px] border border-[#1d2023] bg-[#202326] px-1.5 text-[10.5px] text-[#eff0f1] focus:border-[#3daee9] focus:outline-none"
              >
                {BLEND_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <SpinSlider
                label="Opacity"
                value={Math.round(activeLayer.opacity * 100)}
                min={0}
                max={100}
                suffix="%"
                onChange={(v) => onUpdateLayer(activeLayer.id, { opacity: v / 100 })}
                className="min-w-0 flex-1"
              />
            </div>
          )}

          {/* Layer stack */}
          <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[#202326] bg-[#232629]">
            {displayLayers.map((layer) => {
              const selected = layer.id === activeLayerId;
              const isEditing = editingId === layer.id;

              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  onDoubleClick={() => {
                    setEditingId(layer.id);
                    setNameDraft(layer.name);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLayer(layer.id);
                    }
                  }}
                  className={`mx-1 my-0.5 flex h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-1.5 transition-colors ${
                    selected
                      ? 'border-[#3daee9]/70 bg-[#2a4b61] text-[#eff0f1]'
                      : 'border-transparent bg-[#272b2f] text-[#cfd4d9] hover:border-[#3c434a] hover:bg-[#2f3439]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateLayer(layer.id, { visible: !layer.visible });
                    }}
                    title={layer.visible ? 'Hide layer' : 'Show layer'}
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] ${
                      layer.visible
                        ? 'text-[#dce2e8] hover:bg-white/10'
                        : 'text-[#626a73] hover:bg-white/10'
                    }`}
                  >
                    {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>

                  <div className="canvas-checkerboard-sm flex h-[26px] w-[36px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#141618]">
                    {layer.thumbnail && (
                      <img
                        src={layer.thumbnail}
                        alt={layer.name}
                        className="pixelated max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <input
                        autoFocus
                        value={nameDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onBlur={() => {
                          if (nameDraft.trim()) {
                            onUpdateLayer(layer.id, { name: nameDraft.trim() });
                          }
                          setEditingId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (nameDraft.trim()) {
                              onUpdateLayer(layer.id, { name: nameDraft.trim() });
                            }
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="w-full rounded-[2px] border border-[#3daee9] bg-[#1a1c1f] px-1 py-0.5 text-[11px] text-[#eff0f1] focus:outline-none"
                      />
                    ) : (
                      <div className="truncate text-[11px] font-medium leading-tight">
                        {layer.name}
                      </div>
                    )}
                  </div>

                  {/* Lock + Alpha Lock icons (classic Krita right-edge column) */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateLayer(layer.id, { alphaLock: !layer.alphaLock });
                      }}
                      title="Alpha lock"
                      aria-label="Alpha lock"
                      className={`flex h-5 w-5 items-center justify-center rounded-[2px] font-mono text-[10px] font-bold ${
                        layer.alphaLock
                          ? 'bg-[#3daee9]/30 text-[#3daee9]'
                          : 'text-[#6e767f] hover:bg-white/10 hover:text-[#dce2e8]'
                      }`}
                    >
                      α
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateLayer(layer.id, { locked: !layer.locked });
                      }}
                      title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                      aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                      className={`flex h-5 w-5 items-center justify-center rounded-[2px] ${
                        layer.locked
                          ? 'text-[#f0b35e] hover:bg-white/10'
                          : 'text-[#6e767f] hover:bg-white/10 hover:text-[#dce2e8]'
                      }`}
                    >
                      {layer.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Layer actions bar */}
          <div className="flex h-[28px] shrink-0 items-center justify-between border-t border-[#1d2023] bg-[#31363b] px-1.5">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onAddLayer}
                title="Add new paint layer"
                aria-label="Add layer"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#dce2e8] hover:bg-[#3e444b] hover:text-[#3daee9]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => activeLayer && onDuplicateLayer(activeLayer.id)}
                title="Duplicate active layer"
                aria-label="Duplicate layer"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#dce2e8] hover:bg-[#3e444b]"
              >
                <Copy className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'up')}
                disabled={!activeLayer || layers.indexOf(activeLayer) === layers.length - 1}
                title="Move layer up"
                aria-label="Move layer up"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#dce2e8] hover:bg-[#3e444b] disabled:opacity-30"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'down')}
                disabled={!activeLayer || layers.indexOf(activeLayer) === 0}
                title="Move layer down"
                aria-label="Move layer down"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#dce2e8] hover:bg-[#3e444b] disabled:opacity-30"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => activeLayer && onMergeDown(activeLayer.id)}
                disabled={!activeLayer || layers.indexOf(activeLayer) <= 0}
                title="Merge down"
                aria-label="Merge down"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#dce2e8] hover:bg-[#3e444b] disabled:opacity-30"
              >
                <Combine className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onFlattenAll}
                disabled={layers.length <= 1}
                title="Flatten Image"
                className="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium text-[#cfd4d9] hover:bg-[#3e444b] disabled:opacity-30"
              >
                Flatten
              </button>
              <button
                type="button"
                onClick={() => activeLayer && onDeleteLayer(activeLayer.id)}
                disabled={layers.length <= 1}
                title="Delete layer"
                aria-label="Delete layer"
                className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-[#cfd4d9] hover:bg-[#5b2d31] hover:text-[#f29196] disabled:opacity-30"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        </>
      ) : tab === 'channels' ? (
        <div className="flex min-h-0 flex-1 flex-col divide-y divide-[#202326] overflow-y-auto bg-[#232629]">
          {(
            [
              { key: 'r', label: 'Red', color: '#dc4c4c' },
              { key: 'g', label: 'Green', color: '#47b872' },
              { key: 'b', label: 'Blue', color: '#3d8be9' },
            ] as const
          ).map((ch) => {
            const on = channelFilter[ch.key];
            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => onToggleChannel(ch.key)}
                className="flex items-center justify-between px-3 py-2.5 text-left text-xs hover:bg-[#2d3237]"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-[2px] border border-[#17191b]"
                    style={{ backgroundColor: on ? ch.color : '#2e3338' }}
                  >
                    {on && <Eye className="h-3 w-3 text-[#11151a]" />}
                  </span>
                  <span className={on ? 'font-medium text-[#eff0f1]' : 'text-[#7f878f]'}>
                    {ch.label}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-[#8d959e]">
                  {on ? 'Visible' : 'Muted'}
                </span>
              </button>
            );
          })}
          <div className="px-3 py-2.5 text-[10.5px] leading-relaxed text-[#8b939b]">
            Toggle RGB preview channels to inspect value separation and lighting balance across the
            composite canvas.
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[#202326] bg-[#232629]">
          {[...history].reverse().map((entry, revIdx) => {
            const idx = history.length - 1 - revIdx;
            const current = idx === historyIndex;
            const future = idx > historyIndex;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onJumpHistory(idx)}
                className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                  current
                    ? 'bg-[#2a4b61] font-semibold text-[#eff0f1]'
                    : future
                    ? 'text-[#6c747c] hover:bg-[#2c3035]'
                    : 'text-[#cfd4d9] hover:bg-[#2c3035]'
                }`}
              >
                <span className="truncate">{entry.label}</span>
                <span className="font-mono text-[10px] tabular-nums text-[#8d959e]">
                  #{idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Qt-style bottom tabs */}
      <div className="flex h-[22px] shrink-0 border-t border-[#1d2023] bg-[#232629] text-[10.5px]">
        {(
          [
            { id: 'layers', label: 'Layers' },
            { id: 'channels', label: 'Channels' },
            { id: 'history', label: 'History' },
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
