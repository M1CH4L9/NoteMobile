import type { TextStyle } from 'react-native';

import type { FontSet } from './fonts';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Not `as const` — themes override individual steps (see `softRadii`). */
export type Radii = {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  full: number;
};

export const radii: Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
};

export type Spacing = typeof spacing;

/**
 * Typography roles. Every role resolves to a concrete `fontFamily` (see
 * `fonts.ts` for why) plus explicit line height and tracking, so call sites
 * never have to invent a `lineHeight` again.
 */
export type TypographyRole =
  | 'display'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'bodyStrong'
  | 'editor'
  | 'caption'
  | 'label';

export type Typography = Record<TypographyRole, TextStyle>;

type RoleSpec = {
  size: number;
  lineHeight: number;
  tracking: number;
  weight: keyof FontSet['body'];
  stack: keyof FontSet;
};

const roleSpecs: Record<TypographyRole, RoleSpec> = {
  display: { size: 30, lineHeight: 36, tracking: -0.6, weight: 'bold', stack: 'display' },
  title: { size: 21, lineHeight: 27, tracking: -0.3, weight: 'bold', stack: 'display' },
  subtitle: { size: 16, lineHeight: 22, tracking: -0.1, weight: 'semibold', stack: 'display' },
  body: { size: 15.5, lineHeight: 23, tracking: 0, weight: 'regular', stack: 'body' },
  bodyStrong: { size: 15.5, lineHeight: 23, tracking: 0, weight: 'semibold', stack: 'body' },
  editor: { size: 16, lineHeight: 27, tracking: 0.05, weight: 'regular', stack: 'body' },
  caption: { size: 12.5, lineHeight: 17, tracking: 0.1, weight: 'regular', stack: 'body' },
  label: { size: 12, lineHeight: 15, tracking: 0.4, weight: 'semibold', stack: 'display' },
};

export function buildTypography(fonts: FontSet): Typography {
  const roles = Object.entries(roleSpecs) as [TypographyRole, RoleSpec][];

  return roles.reduce((acc, [role, spec]) => {
    acc[role] = {
      fontFamily: fonts[spec.stack][spec.weight],
      fontSize: spec.size,
      lineHeight: spec.lineHeight,
      letterSpacing: spec.tracking,
    };
    return acc;
  }, {} as Typography);
}

export type ElevationStyle = {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
};

export type Elevation = {
  /** Flat — sits directly on the background. */
  e0: ElevationStyle;
  /** Resting cards, chips. */
  e1: ElevationStyle;
  /** Floating chrome: FAB, snackbar, docked toolbar. */
  e2: ElevationStyle;
  /** Overlays: bottom sheets, menus. */
  e3: ElevationStyle;
};

/**
 * Dark themes get deeper, more opaque shadows (a soft shadow is invisible on a
 * near-black background); light themes get a shadow tinted with the theme hue
 * so cards feel like coloured paper rather than grey boxes.
 */
export function buildElevation(shadowColor: string, isDark: boolean): Elevation {
  const opacity = (light: number, dark: number) => (isDark ? dark : light);

  return {
    e0: {
      shadowColor,
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
      elevation: 0,
    },
    e1: {
      shadowColor,
      shadowOpacity: opacity(0.1, 0.2),
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    e2: {
      shadowColor,
      shadowOpacity: opacity(0.16, 0.32),
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 7,
    },
    e3: {
      shadowColor,
      shadowOpacity: opacity(0.22, 0.44),
      shadowRadius: 26,
      shadowOffset: { width: 0, height: 12 },
      elevation: 14,
    },
  };
}
