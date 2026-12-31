import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { MirrorMode, WorkspaceView } from '../../types/studio';
import { SorevexLogo } from '../icons/SorevexLogo';

interface MenuItem {
  label?: string;
  shortcut?: string;
  separator?: boolean;
  disabled?: boolean;
  checked?: boolean;
  onClick?: () => void;
}

interface MenuBarProps {
  view: WorkspaceView;
  canUndo: boolean;
  canRedo: boolean;
  flipViewX: boolean;
  showGrid: boolean;
  showRulers: boolean;
  rightDockOpen: boolean;
  mirrorMode: MirrorMode;
  onSetView: (v: WorkspaceView) => void;
  onNew: () => void;
  onImport: () => void;
  onSave: () => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearLayer: () => void;
  onFillLayerFg: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onActualSize: () => void;
  onToggleFlipX: () => void;
  onToggleGrid: () => void;
  onToggleRulers: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onResetRotation: () => void;
  onAddLayer: () => void;
  onDuplicateLayer: () => void;
  onMergeDown: () => void;
  onFlattenAll: () => void;
  onDeleteLayer: () => void;
  onSetMirror: (m: MirrorMode) => void;
  onToggleDock: () => void;
  onResetArtwork: () => void;
  isPlaying: boolean;
  onionSkin: boolean;
  timelineVisible: boolean;
  onTogglePlay: () => void;
  onPrevFrame: () => void;
  onNextFrame: () => void;
  onToggleOnionSkin: () => void;
  onAddBlankKeyframe: () => void;
  onDuplicateKeyframe: () => void;
  onToggleTimeline: () => void;
}

export function MenuBar(props: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const menus: { name: string; items: MenuItem[] }[] = [
    {
      name: 'File',
      items: [
        { label: 'New Document...', shortcut: 'Ctrl+N', onClick: props.onNew },
        { label: 'Import Layer Image...', shortcut: 'Ctrl+O', onClick: props.onImport },
        { separator: true },
        { label: 'Save to Browser', shortcut: 'Ctrl+S', onClick: props.onSave },
        { label: 'Export Artwork...', shortcut: 'Ctrl+E', onClick: props.onExport },
        { separator: true },
        { label: 'Reset Blank Canvas', onClick: props.onResetArtwork },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', disabled: !props.canUndo, onClick: props.onUndo },
        { label: 'Redo', shortcut: 'Ctrl+Shift+Z', disabled: !props.canRedo, onClick: props.onRedo },
        { separator: true },
        { label: 'Clear Active Layer', shortcut: 'Del', onClick: props.onClearLayer },
        { label: 'Fill with Foreground Color', onClick: props.onFillLayerFg },
      ],
    },
    {
      name: 'View',
      items: [
        { label: 'Zoom In', shortcut: '+', onClick: props.onZoomIn },
        { label: 'Zoom Out', shortcut: '-', onClick: props.onZoomOut },
        { label: 'Fit to View', onClick: props.onFitView },
        { label: 'Actual Size (100%)', shortcut: '1', onClick: props.onActualSize },
        { separator: true },
        { label: 'Mirror View Horizontally', shortcut: 'M', checked: props.flipViewX, onClick: props.onToggleFlipX },
        { label: 'Show Rulers', checked: props.showRulers, onClick: props.onToggleRulers },
        { label: 'Show Grid', checked: props.showGrid, onClick: props.onToggleGrid },
        { separator: true },
        { label: 'Rotate Canvas Left', shortcut: '4', onClick: props.onRotateLeft },
        { label: 'Rotate Canvas Right', shortcut: '6', onClick: props.onRotateRight },
        { label: 'Reset Rotation', shortcut: '5', onClick: props.onResetRotation },
      ],
    },
    {
      name: 'Image',
      items: [
        { label: 'Flatten Image', onClick: props.onFlattenAll },
        { label: 'New Canvas Dimensions...', onClick: props.onNew },
      ],
    },
    {
      name: 'Layer',
      items: [
        { label: 'New Paint Layer', onClick: props.onAddLayer },
        { label: 'Duplicate Layer', onClick: props.onDuplicateLayer },
        { label: 'Merge with Layer Below', onClick: props.onMergeDown },
        { separator: true },
        { label: 'Remove Layer', onClick: props.onDeleteLayer },
      ],
    },
    {
      name: 'Animation',
      items: [
        { label: props.isPlaying ? 'Pause Playback' : 'Play Animation', shortcut: 'P', onClick: props.onTogglePlay },
        { label: 'Previous Frame', shortcut: ',', onClick: props.onPrevFrame },
        { label: 'Next Frame', shortcut: '.', onClick: props.onNextFrame },
        { separator: true },
        { label: 'Onion Skin', checked: props.onionSkin, onClick: props.onToggleOnionSkin },
        { label: 'Add Blank Keyframe', onClick: props.onAddBlankKeyframe },
        { label: 'Duplicate Keyframe', onClick: props.onDuplicateKeyframe },
        { separator: true },
        { label: 'Show Animation Timeline', checked: props.timelineVisible, onClick: props.onToggleTimeline },
      ],
    },
    {
      name: 'Tools',
      items: [
        { label: 'Symmetry Off', checked: props.mirrorMode === 'none', onClick: () => props.onSetMirror('none') },
        { label: 'Mirror Horizontal', checked: props.mirrorMode === 'horizontal', onClick: () => props.onSetMirror('horizontal') },
        { label: 'Mirror Vertical', checked: props.mirrorMode === 'vertical', onClick: () => props.onSetMirror('vertical') },
        { label: 'Mirror Four-Way', checked: props.mirrorMode === 'both', onClick: () => props.onSetMirror('both') },
        { label: 'Radial Multi-Brush', checked: props.mirrorMode === 'radial', onClick: () => props.onSetMirror('radial') },
      ],
    },
    {
      name: 'Settings',
      items: [
        { label: 'Toggle Right Dockers', checked: props.rightDockOpen, onClick: props.onToggleDock },
        { label: 'Toggle Rulers', checked: props.showRulers, onClick: props.onToggleRulers },
      ],
    },
    {
      name: 'Window',
      items: [
        { label: 'Projects Home', checked: props.view === 'projects', onClick: () => props.onSetView('projects') },
        { label: 'Sorevex Canvas', checked: props.view === 'studio', onClick: () => props.onSetView('studio') },
        { label: 'Repository Explorer', checked: props.view === 'repository', onClick: () => props.onSetView('repository') },
        { label: 'About Sorevex', checked: props.view === 'about', onClick: () => props.onSetView('about') },
        { separator: true },
        { label: 'Show Dock Panels', checked: props.rightDockOpen, onClick: props.onToggleDock },
      ],
    },
    {
      name: 'Help',
      items: [
        { label: 'Keyboard Shortcuts & Overview', onClick: () => props.onSetView('about') },
        { label: 'Browse Upstream Source Tree', onClick: () => props.onSetView('repository') },
      ],
    },
  ];

  return (
    <div
      ref={barRef}
      className="relative z-40 flex h-[25px] shrink-0 items-center justify-between border-b border-[#1b1e21] bg-[#2a2e32] px-2 text-[11.5px] select-none"
    >
      <div className="flex items-center gap-0.5 overflow-x-auto">
        <div className="mr-2 flex items-center gap-1.5 pr-2 border-r border-[#3c4248] whitespace-nowrap shrink-0">
          <SorevexLogo className="h-3.5 w-3.5" />
          <span className="font-semibold tracking-tight text-[#eff0f1]">Sorevex</span>
        </div>

        {menus.map((menu) => {
          const isOpen = openMenu === menu.name;
          return (
            <div key={menu.name} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(isOpen ? null : menu.name)}
                onMouseEnter={() => {
                  if (openMenu && openMenu !== menu.name) setOpenMenu(menu.name);
                }}
                className={`h-[21px] rounded-[2px] px-2 text-[11.5px] whitespace-nowrap transition-colors ${
                  isOpen
                    ? 'bg-[#3daee9] text-[#11151a]'
                    : 'text-[#dfe3e7] hover:bg-[#3a4046]'
                }`}
              >
                {menu.name}
              </button>

              {isOpen && (
                <div className="absolute top-[23px] left-0 z-50 min-w-[215px] rounded-[3px] border border-[#4a5159] bg-[#2a2e32] py-1 shadow-[0_8px_28px_rgba(0,0,0,0.65)]">
                  {menu.items.map((item, idx) => {
                    if (item.separator) {
                      return <div key={`sep-${idx}`} className="my-1 h-px bg-[#3c4248]" />;
                    }
                    return (
                      <button
                        key={item.label}
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenu(null);
                          item.onClick?.();
                        }}
                        className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-[11.5px] text-[#e4e8ec] hover:bg-[#3daee9] hover:text-[#11151a] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#e4e8ec]"
                      >
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="inline-flex w-3 items-center justify-center">
                            {item.checked ? <Check className="h-3 w-3" /> : null}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span className="font-mono text-[10px] opacity-70">{item.shortcut}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Right window title hint */}
      <div className="hidden lg:flex items-center gap-2 text-[10.5px] text-[#8f979f] whitespace-nowrap shrink-0">
        <span>Sorevex</span>
      </div>
    </div>
  );
}
