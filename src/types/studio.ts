export type WorkspaceView = 'projects' | 'studio' | 'repository' | 'about';

export type ToolId =
  | 'brush'
  | 'eraser'
  | 'smudge'
  | 'fill'
  | 'eyedropper'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'move'
  | 'pan'
  | 'zoom';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODE_OPTIONS: { value: BlendMode; label: string; group: string }[] = [
  { value: 'source-over', label: 'Normal', group: 'Normal' },
  { value: 'multiply', label: 'Multiply', group: 'Darken' },
  { value: 'darken', label: 'Darken', group: 'Darken' },
  { value: 'color-burn', label: 'Color Burn', group: 'Darken' },
  { value: 'screen', label: 'Screen', group: 'Lighten' },
  { value: 'lighten', label: 'Lighten', group: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge', group: 'Lighten' },
  { value: 'overlay', label: 'Overlay', group: 'Contrast' },
  { value: 'soft-light', label: 'Soft Light', group: 'Contrast' },
  { value: 'hard-light', label: 'Hard Light', group: 'Contrast' },
  { value: 'difference', label: 'Difference', group: 'Inversion' },
  { value: 'exclusion', label: 'Exclusion', group: 'Inversion' },
  { value: 'hue', label: 'Hue', group: 'Component' },
  { value: 'saturation', label: 'Saturation', group: 'Component' },
  { value: 'color', label: 'Color', group: 'Component' },
  { value: 'luminosity', label: 'Luminosity', group: 'Component' },
];

export type BrushCategory = 'All' | 'Pixel' | 'Dither' | 'Pattern' | 'Shade' | 'Erase';

export type BrushTipType =
  | 'pixel-square'
  | 'pixel-round'
  | 'pixel-diamond'
  | 'pixel-cross'
  | 'pixel-iso'
  | 'pixel-dither'
  | 'pixel-pattern'
  | 'pixel-spray'
  | 'pixel-shade';

export type DitherPatternId =
  | 'dith-25'
  | 'dith-50'
  | 'dith-75'
  | 'dith-bayer4'
  | 'dith-diag'
  | 'dith-horz'
  | 'dith-vert'
  | 'dith-cluster'
  | 'pat-cross'
  | 'pat-dots'
  | 'pat-diamond';

export interface BrushPreset {
  id: string;
  name: string;
  category: Exclude<BrushCategory, 'All'>;
  tip: BrushTipType;
  defaultSize: number;
  defaultOpacity: number;
  flow: number;
  spacing: number;
  hardness: number;
  jitterSize: number;
  jitterAngle: number;
  scatter: number;
  aspectRatio: number;
  angle: number;
  ditherPattern?: DitherPatternId;
  shadeMode?: 'darken' | 'lighten';
  pixelPerfect?: boolean;
  isEraser?: boolean;
  isSmudge?: boolean;
  sourceRef?: string;
  description: string;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0 to 1
  blendMode: BlendMode;
  locked: boolean;
  alphaLock: boolean;
  thumbnail: string;
  offsetX: number;
  offsetY: number;
  /** Sorted frame indices holding explicit keyframes on this layer */
  keyframes: number[];
  /** Whether this layer appears pinned as an animated track in the timeline */
  isAnimated?: boolean;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  activeLayerId: string;
  frameIndex: number;
  layers: Layer[];
  layerDataUrls: Record<string, string>;
}

export interface AnimationSettings {
  fps: number;
  startFrame: number;
  endFrame: number;
  loop: boolean;
  onionSkin: boolean;
}

export type MirrorMode = 'none' | 'horizontal' | 'vertical' | 'both' | 'radial';

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface ColorHSV {
  h: number;
  s: number;
  v: number;
}

export interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

export interface PaletteSwatchSet {
  id: string;
  name: string;
  colors: string[];
}

export interface PopupPaletteState {
  open: boolean;
  screenX: number;
  screenY: number;
}

export interface RepoEntry {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  size: number;
}

export interface RepoMetadata {
  full_name: string;
  html_url: string;
  description: string;
  homepage: string;
  default_branch: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  license: string;
  size_kb: number;
  pushed_at: string;
  topics: string[];
}

export interface RepoSnapshot {
  meta: RepoMetadata;
  languages: Record<string, number>;
  root: RepoEntry[];
  libs: RepoEntry[];
  plugins: RepoEntry[];
  krita: RepoEntry[];
  readme: string;
}
