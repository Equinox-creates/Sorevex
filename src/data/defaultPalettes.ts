import { PaletteSwatchSet } from '../types/studio';

export const DEFAULT_PALETTES: PaletteSwatchSet[] = [
  {
    id: 'sweetie-16',
    name: 'Sweetie 16',
    colors: [
      '#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179',
      '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57',
    ],
  },
  {
    id: 'pico-8',
    name: 'PICO-8 (16)',
    colors: [
      '#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
      '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa',
    ],
  },
  {
    id: 'gameboy-4',
    name: 'Game Boy (4)',
    colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
  },
  {
    id: 'nes-classic',
    name: 'Retro Console (24)',
    colors: [
      '#000000', '#545454', '#a8a8a8', '#fcfcfc', '#a80020', '#e40058', '#f85898', '#f8b8f8',
      '#881400', '#e45c10', '#f8b800', '#f8f080', '#007800', '#00b800', '#58f898', '#a8f8e0',
      '#004058', '#008888', '#00e8d8', '#3cbcfc', '#0000fc', '#4428bc', '#940084', '#d8b8f8',
    ],
  },
  {
    id: 'vapor-pixel',
    name: 'Cyber Dusk (16)',
    colors: [
      '#0d0818', '#1f1035', '#3e1a5e', '#752988', '#c63b8c', '#ff6e9c', '#ffae73', '#fff0b3',
      '#10253a', '#1b4768', '#2a7da0', '#41c4cc', '#88f2d4', '#f2f7f5', '#8f9bb3', '#495069',
    ],
  },
];

export const INITIAL_RECENT_COLORS = [
  '#1a1c2c',
  '#ef7d57',
  '#ffcd75',
  '#38b764',
  '#41a6f6',
  '#b13e53',
  '#f4f4f4',
  '#333c57',
];
