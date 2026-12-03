import {
  catEyePath,
  catFacePath,
  pawPath,
  yarnBallPath,
} from '@/components/decor/glyphs';
import type { MotifId } from '@/constants/themes';

/**
 * Wallpaper shapes, all authored inside a 100×100 box centred on (50, 50) so
 * `ThemeBackdrop` can place them with a single translate/scale/rotate.
 *
 * `tint` picks which theme colour the shape takes: the accent hue carries the
 * theme, the secondary hue keeps the pattern from reading as one flat colour.
 */
export type MotifShape = {
  path: string;
  tint: 'accent' | 'secondary';
  /** Relative size multiplier applied on top of the scatter's own jitter. */
  weight: number;
};

/** Cherry blossom petal — rounded body, notched tip. */
const petal: MotifShape = {
  path: 'M50 95 C29 81 18 58 27 37 C32 24 43 19 47 31 L50 41 L53 31 C57 19 68 24 73 37 C82 58 71 81 50 95 Z',
  tint: 'accent',
  weight: 1,
};

/** Small five-petal blossom, used sparsely between single petals. */
const blossom: MotifShape = {
  path: 'M50 22 C58 22 63 28 62 36 C70 32 78 35 80 43 C82 51 77 57 69 58 C74 64 73 72 66 76 C59 80 52 77 50 69 C48 77 41 80 34 76 C27 72 26 64 31 58 C23 57 18 51 20 43 C22 35 30 32 38 36 C37 28 42 22 50 22 Z',
  tint: 'secondary',
  weight: 0.85,
};

/** Simple pointed leaf. */
const leaf: MotifShape = {
  path: 'M50 5 C81 27 85 63 50 96 C15 63 19 27 50 5 Z',
  tint: 'accent',
  weight: 1,
};

/** Leaf seen edge-on, for variety in the matcha pattern. */
const sprig: MotifShape = {
  path: 'M22 82 C36 74 52 60 62 42 C68 31 71 22 72 14 C64 18 54 24 45 34 C31 49 24 66 22 82 Z',
  tint: 'secondary',
  weight: 0.9,
};

/** Four-point sparkle. */
const sparkle: MotifShape = {
  path: 'M50 3 C54 31 69 46 97 50 C69 54 54 69 50 97 C46 69 31 54 3 50 C31 46 46 31 50 3 Z',
  tint: 'accent',
  weight: 1,
};

/** Plain dot, to break up the sparkle rhythm. */
const dot: MotifShape = {
  path: 'M50 34 C58.8 34 66 41.2 66 50 C66 58.8 58.8 66 50 66 C41.2 66 34 58.8 34 50 C34 41.2 41.2 34 50 34 Z',
  tint: 'secondary',
  weight: 0.5,
};

/** Paw print — the cat themes' signature shape. */
const paw: MotifShape = {
  path: pawPath,
  tint: 'accent',
  weight: 0.95,
};

/** Cat head silhouette, used sparingly between paws. */
const catFace: MotifShape = {
  path: catFacePath,
  tint: 'secondary',
  weight: 0.9,
};

/** Yarn ball — keeps the neko wallpaper on-theme without sakura petals. */
const yarn: MotifShape = {
  path: yarnBallPath,
  tint: 'secondary',
  weight: 0.75,
};

/** Amber-friendly almond eye for the sparse noir motif. */
const catEye: MotifShape = {
  path: catEyePath,
  tint: 'accent',
  weight: 0.55,
};

export const motifShapes: Record<Exclude<MotifId, 'none'>, MotifShape[]> = {
  petals: [petal, petal, blossom],
  leaves: [leaf, sprig, leaf],
  stars: [sparkle, dot, sparkle, dot],
  // Paws lead; cat face + yarn keep it feline without reading as a stamp sheet.
  neko: [paw, catFace, paw, yarn],
  // Understated black-cat set — paws, a quiet eye, and dots.
  paws: [paw, catEye, paw, dot],
};
