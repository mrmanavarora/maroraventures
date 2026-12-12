import { contrastRatio } from '../contrast';
import { palettes, type Palette } from '../tokens';

const AA_TEXT = 4.5;
const AA_UI = 3;

type Pair = [keyof Palette, keyof Palette, number];

const pairs: Pair[] = [
  ['text', 'background', AA_TEXT],
  ['text', 'surface', AA_TEXT],
  ['text', 'surfaceAlt', AA_TEXT],
  ['textMuted', 'background', AA_TEXT],
  ['textMuted', 'surface', AA_TEXT],
  ['textMuted', 'surfaceAlt', AA_TEXT],
  ['primary', 'surface', AA_TEXT],
  ['primary', 'background', AA_TEXT],
  ['onPrimary', 'primary', AA_TEXT],
  ['onHeader', 'header', AA_TEXT],
  ['onHeaderMuted', 'header', AA_TEXT],
  ['success', 'surface', AA_TEXT],
  ['danger', 'surface', AA_TEXT],
  ['warning', 'warningBg', AA_TEXT],
  ['primary', 'tabBar', AA_TEXT],
  ['tabInactive', 'tabBar', AA_TEXT],
  ['primary', 'track', AA_UI],
];

describe.each(Object.entries(palettes))('%s palette', (_name, palette) => {
  it.each(pairs)('%s on %s meets AA', (fg, bg, min) => {
    const ratio = contrastRatio(palette[fg] as string, palette[bg] as string);
    expect(ratio).toBeGreaterThanOrEqual(min);
  });
});
