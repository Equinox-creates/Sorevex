import React from 'react';
import {
  Blend,
  Brush,
  Circle,
  Eraser,
  Hand,
  Minus,
  Move,
  PaintBucket,
  Pipette,
  Sparkles,
  Square,
  ZoomIn,
} from 'lucide-react';
import { MirrorMode, ToolId } from '../../types/studio';

interface ToolboxProps {
  activeTool: ToolId;
  mirrorMode: MirrorMode;
  onSelectTool: (tool: ToolId) => void;
  onToggleRadialSymmetry: () => void;
}

interface ToolItem {
  id: string;
  label: string;
  shortcut: string;
  toolId?: ToolId;
  isSymmetry?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const GROUPS: ToolItem[][] = [
  [
    { id: 'brush', toolId: 'brush', label: 'Freehand Brush', shortcut: 'B', icon: Brush },
    { id: 'eraser', toolId: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser },
    { id: 'line', toolId: 'line', label: 'Line Tool', shortcut: 'L', icon: Minus },
    { id: 'rect', toolId: 'rect', label: 'Rectangle Tool', shortcut: 'R', icon: Square },
    { id: 'ellipse', toolId: 'ellipse', label: 'Ellipse Tool', shortcut: 'O', icon: Circle },
    { id: 'multibrush', isSymmetry: true, label: 'Multibrush Symmetry', shortcut: 'Q', icon: Sparkles },
  ],
  [
    { id: 'move', toolId: 'move', label: 'Move Layer', shortcut: 'V', icon: Move },
    { id: 'fill', toolId: 'fill', label: 'Fill Bucket', shortcut: 'F', icon: PaintBucket },
    { id: 'smudge', toolId: 'smudge', label: 'Smudge / Blend', shortcut: 'S', icon: Blend },
    { id: 'eyedropper', toolId: 'eyedropper', label: 'Color Sampler', shortcut: 'I', icon: Pipette },
  ],
  [
    { id: 'pan', toolId: 'pan', label: 'Pan Canvas', shortcut: 'H', icon: Hand },
    { id: 'zoom', toolId: 'zoom', label: 'Zoom Tool', shortcut: 'Z', icon: ZoomIn },
  ],
];

export function Toolbox({
  activeTool,
  mirrorMode,
  onSelectTool,
  onToggleRadialSymmetry,
}: ToolboxProps) {
  return (
    <aside
      aria-label="Sorevex Toolbox"
      className="flex w-[60px] shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-[#1b1e21] bg-[#31363b] py-1.5 select-none"
    >
      {GROUPS.map((group, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && <div className="h-px w-11 bg-[#202326] shadow-[0_1px_0_#434950]" />}
          <div className="grid grid-cols-2 gap-[2px]">
            {group.map((item) => {
              const Icon = item.icon;
              const active = item.isSymmetry
                ? mirrorMode === 'radial'
                : item.toolId === activeTool;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.isSymmetry) onToggleRadialSymmetry();
                    else if (item.toolId) onSelectTool(item.toolId);
                  }}
                  title={`${item.label} (${item.shortcut})`}
                  aria-label={item.label}
                  aria-pressed={active}
                  className={`flex h-[25px] w-[25px] items-center justify-center rounded-[2px] border transition-colors ${
                    active
                      ? 'border-[#3daee9] bg-[#3daee9]/28 text-[#eff0f1]'
                      : 'border-transparent text-[#c8ced4] hover:border-[#4c535c] hover:bg-[#3e444b] hover:text-[#eff0f1]'
                  }`}
                >
                  <Icon className="h-[14px] w-[14px]" />
                </button>
              );
            })}
          </div>
        </React.Fragment>
      ))}
    </aside>
  );
}
