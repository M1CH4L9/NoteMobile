import { proFonts, softFonts, type FontSet } from './fonts';
import {
  charcoalColors,
  lavenderColors,
  matchaColors,
  midnightColors,
  nekoColors,
  nekoNightColors,
  nekoNoirColors,
  nekoVioletColors,
  sakuraColors,
  sakuraNightColors,
  type ThemeColors,
} from './palettes';
import {
  buildElevation,
  buildTypography,
  radii,
  spacing,
  type Elevation,
  type Radii,
  type Spacing,
  type Typography,
} from './tokens';

export type ThemeId =
  | 'midnight'
  | 'charcoal'
  | 'sakura'
  | 'sakura-dark'
  | 'matcha'
  | 'lavender'
  | 'neko'
  | 'neko-night'
  | 'neko-violet'
  | 'neko-noir';

/** Vector wallpaper drawn by `ThemeBackdrop`. */
export type MotifId = 'none' | 'petals' | 'leaves' | 'stars' | 'neko' | 'paws';

/**
 * Ambient bloom behind the page. `soft` is a single accent halo under the
 * header; `bold` adds a second, secondary-hued bloom in the opposite corner so
 * the background reads as two colours rather than one flat tint.
 */
export type GlowStyle = 'none' | 'soft' | 'bold';

/**
 * Playful substitutions a theme can opt into. Keeping these as data means the
 * cat themes get their character without any component learning a theme id.
 */
export type ThemePersonality = {
  /** Glyph on the floating action button. */
  fab: 'plus' | 'paw' | 'cat';
  /** Mark drawn inside a checked checkbox. */
  check: 'tick' | 'paw';
  /** Illustration style used by `EmptyState`. */
  art: 'note' | 'cat';
  /** Treatment applied to pinned note cards. */
  pinned: 'rail' | 'ears';
  /** Glyph beside the pin badge and the pinned-section heading. */
  accentGlyph: 'none' | 'paw';
};

const defaultPersonality: ThemePersonality = {
  fab: 'plus',
  check: 'tick',
  art: 'note',
  pinned: 'rail',
  accentGlyph: 'none',
};

const catPersonality: ThemePersonality = {
  fab: 'cat',
  check: 'paw',
  art: 'cat',
  pinned: 'ears',
  accentGlyph: 'paw',
};

export type AppTheme = {
  id: ThemeId;
  label: string;
  description: string;
  emoji: string;
  isDark: boolean;
  statusBarStyle: 'light' | 'dark';
  colors: ThemeColors;
  radii: Radii;
  spacing: Spacing;
  typography: Typography;
  elevation: Elevation;
  fonts: FontSet;
  personality: ThemePersonality;
  decorations: {
    motif: MotifId;
    /** Number of motif shapes scattered across the screen. */
    density: number;
    opacity: number;
    glow: GlowStyle;
  };
};

type ThemeSpec = {
  id: ThemeId;
  label: string;
  description: string;
  emoji: string;
  isDark: boolean;
  colors: ThemeColors;
  fonts: FontSet;
  /** Cute themes get chunkier corners. */
  soft?: boolean;
  personality?: ThemePersonality;
  decorations: AppTheme['decorations'];
};

const softRadii: Radii = { ...radii, sm: 12, md: 18, lg: 24, xl: 30 };

function buildTheme(spec: ThemeSpec): AppTheme {
  return {
    id: spec.id,
    label: spec.label,
    description: spec.description,
    emoji: spec.emoji,
    isDark: spec.isDark,
    statusBarStyle: spec.isDark ? 'light' : 'dark',
    colors: spec.colors,
    radii: spec.soft ? softRadii : radii,
    spacing,
    typography: buildTypography(spec.fonts),
    elevation: buildElevation(spec.colors.shadowColor, spec.isDark),
    fonts: spec.fonts,
    personality: spec.personality ?? defaultPersonality,
    decorations: spec.decorations,
  };
}

export const midnightTheme = buildTheme({
  id: 'midnight',
  label: 'Fiolet noc',
  description: 'Głęboka czerń z fioletową poświatą',
  emoji: '🌌',
  isDark: true,
  colors: midnightColors,
  fonts: proFonts,
  decorations: { motif: 'none', density: 0, opacity: 0, glow: 'soft' },
});

export const charcoalTheme = buildTheme({
  id: 'charcoal',
  label: 'Węgiel',
  description: 'Czysty, techniczny grafit bez ozdób',
  emoji: '🪨',
  isDark: true,
  colors: charcoalColors,
  fonts: proFonts,
  decorations: { motif: 'none', density: 0, opacity: 0, glow: 'none' },
});

export const sakuraTheme = buildTheme({
  id: 'sakura',
  label: 'Sakura',
  description: 'Ciepły róż z płatkami wiśni i szałwią',
  emoji: '🌸',
  isDark: false,
  colors: sakuraColors,
  fonts: softFonts,
  soft: true,
  decorations: { motif: 'petals', density: 16, opacity: 0.1, glow: 'soft' },
});

export const sakuraNightTheme = buildTheme({
  id: 'sakura-dark',
  label: 'Sakura noc',
  description: 'Śliwkowy mrok z różem i lawendą',
  emoji: '🌙',
  isDark: true,
  colors: sakuraNightColors,
  fonts: softFonts,
  soft: true,
  decorations: { motif: 'petals', density: 14, opacity: 0.14, glow: 'soft' },
});

export const matchaTheme = buildTheme({
  id: 'matcha',
  label: 'Matcha',
  description: 'Spokojna zieleń z odrobiną terakoty',
  emoji: '🍵',
  isDark: false,
  colors: matchaColors,
  fonts: softFonts,
  soft: true,
  decorations: { motif: 'leaves', density: 15, opacity: 0.1, glow: 'soft' },
});

export const lavenderTheme = buildTheme({
  id: 'lavender',
  label: 'Lawenda',
  description: 'Chłodny fiolet z gwiazdami i brzoskwinią',
  emoji: '💜',
  isDark: false,
  colors: lavenderColors,
  fonts: softFonts,
  soft: true,
  decorations: { motif: 'stars', density: 18, opacity: 0.11, glow: 'soft' },
});

export const nekoNightTheme = buildTheme({
  id: 'neko-night',
  label: 'Nocny kotek',
  description: 'Różowy kot w śliwkowej nocy, łapki zamiast ikon',
  emoji: '🐈‍⬛',
  isDark: true,
  colors: nekoNightColors,
  fonts: softFonts,
  soft: true,
  personality: catPersonality,
  decorations: { motif: 'neko', density: 20, opacity: 0.22, glow: 'bold' },
});

export const nekoVioletTheme = buildTheme({
  id: 'neko-violet',
  label: 'Kotek w fiolecie',
  description: 'Liliowy kot z różowym pyszczkiem',
  emoji: '😽',
  isDark: true,
  colors: nekoVioletColors,
  fonts: softFonts,
  soft: true,
  personality: catPersonality,
  decorations: { motif: 'neko', density: 19, opacity: 0.21, glow: 'bold' },
});

export const nekoNoirTheme = buildTheme({
  id: 'neko-noir',
  label: 'Czarny kotek',
  description: 'Czarny kot i bursztynowe ślepia — spokojnie i elegancko',
  emoji: '🐈‍⬛',
  isDark: true,
  colors: nekoNoirColors,
  fonts: softFonts,
  soft: true,
  personality: catPersonality,
  decorations: { motif: 'paws', density: 13, opacity: 0.14, glow: 'bold' },
});

export const nekoTheme = buildTheme({
  id: 'neko',
  label: 'Kotek',
  description: 'Kremowy dzień z różem i łapkami',
  emoji: '🐱',
  isDark: false,
  colors: nekoColors,
  fonts: softFonts,
  soft: true,
  personality: catPersonality,
  decorations: { motif: 'neko', density: 19, opacity: 0.17, glow: 'bold' },
});

export const themes: Record<ThemeId, AppTheme> = {
  midnight: midnightTheme,
  charcoal: charcoalTheme,
  sakura: sakuraTheme,
  'sakura-dark': sakuraNightTheme,
  matcha: matchaTheme,
  lavender: lavenderTheme,
  neko: nekoTheme,
  'neko-night': nekoNightTheme,
  'neko-violet': nekoVioletTheme,
  'neko-noir': nekoNoirTheme,
};

/** Cat themes lead each group — they are the ones worth discovering first. */
export const themeList: AppTheme[] = [
  nekoTheme,
  sakuraTheme,
  matchaTheme,
  lavenderTheme,
  nekoNightTheme,
  nekoVioletTheme,
  nekoNoirTheme,
  midnightTheme,
  sakuraNightTheme,
  charcoalTheme,
];

export const lightThemes = themeList.filter((theme) => !theme.isDark);
export const darkThemes = themeList.filter((theme) => theme.isDark);

export const defaultLightThemeId: ThemeId = 'sakura';
export const defaultDarkThemeId: ThemeId = 'midnight';

/** Ids used before the theme rebuild, so a stored preference still resolves. */
const legacyThemeIds: Record<string, ThemeId> = {
  dark: 'midnight',
  cute: 'sakura',
  'cute-dark': 'sakura-dark',
};

export function resolveThemeId(stored: string | null | undefined): ThemeId | null {
  if (!stored) return null;
  if (stored in themes) return stored as ThemeId;
  return legacyThemeIds[stored] ?? null;
}

export { radii, spacing } from './tokens';
export type { Elevation, ElevationStyle, Typography } from './tokens';
export type { ThemeColors } from './palettes';
export type { FontSet } from './fonts';
