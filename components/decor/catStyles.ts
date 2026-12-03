/**
 * User-selectable cat styling.
 *
 * Each theme ships a `personality` describing whether it uses a cat face on the
 * FAB and ears on pinned cards. These settings let the reader override *which*
 * cat, independently of the palette — `auto` keeps whatever the theme asked for.
 */

export type CatFaceStyle = 'silhouette' | 'filled' | 'outline' | 'happy';
export type CatEarStyle = 'card' | 'accentRim' | 'accent' | 'tucked';

export type CatFaceSetting = 'auto' | CatFaceStyle;
export type CatEarSetting = 'auto' | CatEarStyle;

/** What `auto` resolves to on a theme that asked for a cat. */
export const defaultCatFace: CatFaceStyle = 'happy';
export const defaultCatEars: CatEarStyle = 'accentRim';

export const catFaceOptions: { id: CatFaceSetting; label: string }[] = [
  { id: 'auto', label: 'Motyw' },
  { id: 'happy', label: 'Wesoły' },
  { id: 'outline', label: 'Kontur' },
  { id: 'filled', label: 'Pełny' },
  { id: 'silhouette', label: 'Sylwetka' },
];

export const catEarOptions: { id: CatEarSetting; label: string }[] = [
  { id: 'auto', label: 'Motyw' },
  { id: 'accentRim', label: 'Obwódka' },
  { id: 'card', label: 'Karta' },
  { id: 'accent', label: 'Pełne' },
  { id: 'tucked', label: 'Szerokie' },
];

export type EarGeometry = {
  /** Rendered ear width, in DP. */
  width: number;
  /** How far the ear rises above the card. */
  height: number;
  /** How much of the ear's base hides behind the card, killing the seam. */
  overlap: number;
  /** Distance in from each card edge. */
  inset: number;
  /** Card's top corner radius while ears show — squarer reads as attached. */
  cornerRadius: number;
  fill: 'surface' | 'accent';
  stroke: 'border' | 'accent' | 'none';
  /** Whether the card's own border switches to the accent colour. */
  accentBorder: boolean;
  left: string;
  right: string;
};

const roundLeft = 'M4 40 C2 24 5 8 11 4 C16 1 22 6 28 14 L36 26 C28 29 23 33 20 40 Z';
const roundRight = 'M36 40 C38 24 35 8 29 4 C24 1 18 6 12 14 L4 26 C12 29 17 33 20 40 Z';
const wideLeft = 'M6 40 C3 26 6 12 12 8 C17 5 23 10 28 18 L34 28 C27 30 22 34 20 40 Z';
const wideRight = 'M34 40 C37 26 34 12 28 8 C23 5 17 10 12 18 L6 28 C13 30 18 34 20 40 Z';

export const earGeometry: Record<CatEarStyle, EarGeometry> = {
  card: {
    width: 42,
    height: 16,
    overlap: 12,
    inset: 10,
    cornerRadius: 10,
    fill: 'surface',
    stroke: 'border',
    accentBorder: false,
    left: roundLeft,
    right: roundRight,
  },
  accentRim: {
    width: 42,
    height: 16,
    overlap: 12,
    inset: 10,
    cornerRadius: 10,
    fill: 'surface',
    stroke: 'accent',
    accentBorder: true,
    left: roundLeft,
    right: roundRight,
  },
  accent: {
    width: 42,
    height: 17,
    overlap: 12,
    inset: 10,
    cornerRadius: 10,
    fill: 'accent',
    stroke: 'none',
    accentBorder: false,
    left: roundLeft,
    right: roundRight,
  },
  tucked: {
    width: 38,
    height: 14,
    overlap: 10,
    inset: 0,
    cornerRadius: 4,
    fill: 'surface',
    stroke: 'border',
    accentBorder: false,
    left: wideLeft,
    right: wideRight,
  },
};
