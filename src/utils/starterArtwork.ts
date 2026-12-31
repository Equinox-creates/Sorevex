import { Layer } from '../types/studio';
import { createLayerThumbnail } from './painting';

export interface StarterDocument {
  width: number;
  height: number;
  title: string;
  fps: number;
  startFrame: number;
  endFrame: number;
  layers: Layer[];
  /** layerId -> frameIndex -> canvas */
  frames: Record<string, Record<number, HTMLCanvasElement>>;
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

/**
 * Creates a clean, empty, ready-to-animate pixel art sprite project with
 * zero sample images: a solid background layer and an empty transparent sprite layer.
 */
export function createBlankDocument(
  width = 64,
  height = 64,
  backgroundHex: string | 'transparent' = '#ffffff'
): StarterDocument {
  const bgId = `layer-bg-${Date.now()}`;
  const paintId = `layer-sprite-${Date.now() + 1}`;

  const bg = makeCanvas(width, height);
  if (backgroundHex !== 'transparent') {
    const bCtx = bg.getContext('2d')!;
    bCtx.fillStyle = backgroundHex;
    bCtx.fillRect(0, 0, width, height);
  }

  const paint0 = makeCanvas(width, height);

  return {
    width,
    height,
    title: 'sprite-1.svx',
    fps: 10,
    startFrame: 0,
    endFrame: 15,
    layers: [
      {
        id: bgId,
        name: 'Background',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        locked: false,
        alphaLock: false,
        thumbnail: createLayerThumbnail(bg),
        offsetX: 0,
        offsetY: 0,
        keyframes: [0],
        isAnimated: false,
      },
      {
        id: paintId,
        name: 'Sprite Layer 1',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
        locked: false,
        alphaLock: false,
        thumbnail: createLayerThumbnail(paint0),
        offsetX: 0,
        offsetY: 0,
        keyframes: [0],
        isAnimated: true,
      },
    ],
    frames: {
      [bgId]: { 0: bg },
      [paintId]: { 0: paint0 },
    },
  };
}
