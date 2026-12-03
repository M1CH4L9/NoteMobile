/**
 * Colour ramps, one per theme.
 *
 * Contrast targets: `textPrimary` and `textSecondary` clear 4.5:1 against
 * `background` and `surface`; `textTertiary` clears 3:1 and is only used for
 * de-emphasised metadata. `textOnAccent` is chosen per theme because some
 * accents are light enough that white would fail on them.
 */
export type ThemeColors = {
  /** Flat fallback behind everything (also the native window colour). */
  background: string;
  /** Ambient wash painted over `background` by ThemeBackdrop. */
  backgroundGradient: [string, string, string];
  surface: string;
  surfaceElevated: string;
  surfaceSunken: string;

  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textOnAccent: string;

  border: string;
  borderStrong: string;

  accent: string;
  accentLight: string;
  accentDark: string;
  /** Translucent accent wash for chips, badges and selected rows. */
  accentSoft: string;
  accentGradient: [string, string];

  /** Second hue — tags, checklist accents, illustration details. */
  secondary: string;
  secondarySoft: string;

  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;

  highlight: string;
  highlightActive: string;

  /** Scrim behind sheets and modals. */
  overlay: string;
  shadowColor: string;
  /** Radial bloom rendered behind the header by ThemeBackdrop. */
  glow: string;
};

export const midnightColors: ThemeColors = {
  background: '#0B0A0F',
  backgroundGradient: ['#151223', '#0C0B12', '#0B0A0F'],
  surface: '#17151F',
  surfaceElevated: '#211E2C',
  surfaceSunken: '#0F0E14',

  textPrimary: '#F3F1F8',
  textSecondary: '#A6A0B8',
  textTertiary: '#726C85',
  textOnAccent: '#FFFFFF',

  border: '#2A2637',
  borderStrong: '#3B3450',

  accent: '#8B5CF6',
  accentLight: '#A78BFA',
  accentDark: '#6D28D9',
  accentSoft: 'rgba(139, 92, 246, 0.16)',
  accentGradient: ['#A78BFA', '#7C3AED'],

  secondary: '#38D9E0',
  secondarySoft: 'rgba(56, 217, 224, 0.14)',

  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',

  highlight: 'rgba(167, 139, 250, 0.30)',
  highlightActive: 'rgba(167, 139, 250, 0.62)',

  overlay: 'rgba(5, 4, 9, 0.68)',
  shadowColor: '#000000',
  glow: 'rgba(139, 92, 246, 0.34)',
};

export const charcoalColors: ThemeColors = {
  background: '#0E0F11',
  backgroundGradient: ['#171A1E', '#101113', '#0E0F11'],
  surface: '#17191D',
  surfaceElevated: '#1F2229',
  surfaceSunken: '#0A0B0D',

  textPrimary: '#EDEFF2',
  textSecondary: '#9FA5AF',
  textTertiary: '#6B717B',
  textOnAccent: '#0B1220',

  border: '#282C33',
  borderStrong: '#3A3F49',

  accent: '#5B9BF3',
  accentLight: '#8CBBF8',
  accentDark: '#3B7AD1',
  accentSoft: 'rgba(91, 155, 243, 0.16)',
  accentGradient: ['#8CBBF8', '#4A86DE'],

  secondary: '#F2B34B',
  secondarySoft: 'rgba(242, 179, 75, 0.15)',

  success: '#4ADE80',
  warning: '#F2B34B',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.15)',

  highlight: 'rgba(140, 187, 248, 0.28)',
  highlightActive: 'rgba(140, 187, 248, 0.58)',

  overlay: 'rgba(4, 5, 6, 0.7)',
  shadowColor: '#000000',
  glow: 'rgba(91, 155, 243, 0.22)',
};

export const sakuraColors: ThemeColors = {
  background: '#FFF8F7',
  backgroundGradient: ['#FFEFF4', '#FFF8F7', '#FDF6F2'],
  surface: '#FFFFFF',
  surfaceElevated: '#FFF2F6',
  surfaceSunken: '#FBEBEF',

  textPrimary: '#3F2833',
  textSecondary: '#785969',
  textTertiary: '#8F7682',
  textOnAccent: '#FFFFFF',

  border: '#F4DCE3',
  borderStrong: '#E6C2CC',

  accent: '#D94F86',
  accentLight: '#F48FB4',
  accentDark: '#AF3568',
  accentSoft: 'rgba(217, 79, 134, 0.12)',
  accentGradient: ['#EE72A2', '#C13F76'],

  secondary: '#5E9E82',
  secondarySoft: 'rgba(94, 158, 130, 0.15)',

  success: '#4E9E77',
  warning: '#C98A22',
  danger: '#D64C4C',
  dangerSoft: 'rgba(214, 76, 76, 0.12)',

  highlight: 'rgba(244, 143, 180, 0.42)',
  highlightActive: 'rgba(217, 79, 134, 0.55)',

  overlay: 'rgba(63, 40, 51, 0.42)',
  shadowColor: '#C4899E',
  glow: 'rgba(244, 143, 180, 0.5)',
};

export const sakuraNightColors: ThemeColors = {
  background: '#141018',
  backgroundGradient: ['#231729', '#161119', '#141018'],
  surface: '#1F1826',
  surfaceElevated: '#2A2033',
  surfaceSunken: '#100D14',

  textPrimary: '#F8EBF2',
  textSecondary: '#C0A7B7',
  textTertiary: '#8D7684',
  textOnAccent: '#2C1220',

  border: '#382C43',
  borderStrong: '#4C3B59',

  accent: '#F472B6',
  accentLight: '#FBA5CE',
  accentDark: '#DB4E96',
  accentSoft: 'rgba(244, 114, 182, 0.16)',
  accentGradient: ['#FBA5CE', '#E85DA6'],

  secondary: '#A78BFA',
  secondarySoft: 'rgba(167, 139, 250, 0.18)',

  success: '#5FD8A4',
  warning: '#F5C264',
  danger: '#FB7185',
  dangerSoft: 'rgba(251, 113, 133, 0.16)',

  highlight: 'rgba(244, 114, 182, 0.3)',
  highlightActive: 'rgba(251, 165, 206, 0.6)',

  overlay: 'rgba(9, 5, 11, 0.7)',
  shadowColor: '#000000',
  glow: 'rgba(244, 114, 182, 0.3)',
};

export const matchaColors: ThemeColors = {
  background: '#F4F8F2',
  backgroundGradient: ['#EAF4E7', '#F4F8F2', '#F9F6EE'],
  surface: '#FFFFFF',
  surfaceElevated: '#EEF5EB',
  surfaceSunken: '#E6F0E2',

  textPrimary: '#22331F',
  textSecondary: '#556A50',
  textTertiary: '#74846C',
  textOnAccent: '#FFFFFF',

  border: '#DBE8D5',
  borderStrong: '#BFD5B6',

  accent: '#3F8F63',
  accentLight: '#6FBE8C',
  accentDark: '#2C6B49',
  accentSoft: 'rgba(63, 143, 99, 0.12)',
  accentGradient: ['#5CAE7B', '#2E7A52'],

  secondary: '#BC6A3C',
  secondarySoft: 'rgba(188, 106, 60, 0.13)',

  success: '#3F8F63',
  warning: '#B5811F',
  danger: '#C24B3C',
  dangerSoft: 'rgba(194, 75, 60, 0.12)',

  highlight: 'rgba(111, 190, 140, 0.4)',
  highlightActive: 'rgba(63, 143, 99, 0.55)',

  overlay: 'rgba(24, 38, 22, 0.42)',
  shadowColor: '#7C9E85',
  glow: 'rgba(111, 190, 140, 0.42)',
};

/** Headline cat theme: plum-black night, neon-soft pink, kawaii pink-and-mint. */
export const nekoNightColors: ThemeColors = {
  background: '#150E17',
  // Deliberate purple-top → plum-bottom sweep rather than a near-flat wash.
  backgroundGradient: ['#43154E', '#190F1D', '#2E1029'],
  surface: '#211725',
  surfaceElevated: '#2D2032',
  surfaceSunken: '#100A12',

  textPrimary: '#FCEAF3',
  textSecondary: '#C9A9BD',
  textTertiary: '#96798B',
  // The pink accents are far too light for white text to survive on them.
  textOnAccent: '#2B0F1E',

  border: '#3C2B45',
  borderStrong: '#543C5F',

  accent: '#FF6FB5',
  accentLight: '#FFA3D2',
  accentDark: '#E14C96',
  accentSoft: 'rgba(255, 111, 181, 0.16)',
  accentGradient: ['#FFA3D2', '#F0559F'],

  secondary: '#63DFC8',
  secondarySoft: 'rgba(99, 223, 200, 0.15)',

  success: '#63DFC8',
  warning: '#FFC96B',
  danger: '#FF7A8A',
  dangerSoft: 'rgba(255, 122, 138, 0.16)',

  highlight: 'rgba(255, 111, 181, 0.3)',
  highlightActive: 'rgba(255, 163, 210, 0.6)',

  overlay: 'rgba(8, 4, 10, 0.7)',
  shadowColor: '#000000',
  glow: 'rgba(255, 111, 181, 0.32)',
};

/** Violet counterpart — same cat, dreamier mood. */
export const nekoVioletColors: ThemeColors = {
  background: '#120F1E',
  backgroundGradient: ['#332661', '#161226', '#2A1740'],
  surface: '#1C1730',
  surfaceElevated: '#27203F',
  surfaceSunken: '#0D0A18',

  textPrimary: '#EDE8FF',
  textSecondary: '#B2A8D2',
  textTertiary: '#82789E',
  textOnAccent: '#150F2B',

  border: '#332B4E',
  borderStrong: '#473C68',

  accent: '#B18CFF',
  accentLight: '#CBB2FF',
  accentDark: '#8C63E8',
  accentSoft: 'rgba(177, 140, 255, 0.16)',
  accentGradient: ['#CBB2FF', '#9A73F2'],

  secondary: '#FF9ECF',
  secondarySoft: 'rgba(255, 158, 207, 0.16)',

  success: '#7BE0B0',
  warning: '#FFD07A',
  danger: '#FF8095',
  dangerSoft: 'rgba(255, 128, 149, 0.16)',

  highlight: 'rgba(177, 140, 255, 0.3)',
  highlightActive: 'rgba(203, 178, 255, 0.6)',

  overlay: 'rgba(6, 4, 14, 0.72)',
  shadowColor: '#000000',
  glow: 'rgba(177, 140, 255, 0.3)',
};

/** Black cat: near-neutral charcoal lit only by amber eyes. */
export const nekoNoirColors: ThemeColors = {
  background: '#0C0C0E',
  // The most restrained of the four — a black cat should stay a black cat.
  backgroundGradient: ['#24201A', '#0E0E11', '#14161A'],
  surface: '#151519',
  surfaceElevated: '#1E1E23',
  surfaceSunken: '#08080A',

  textPrimary: '#F0EFEC',
  textSecondary: '#ABA79F',
  textTertiary: '#7A766F',
  textOnAccent: '#1A1207',

  border: '#26262B',
  borderStrong: '#38373E',

  accent: '#F5B942',
  accentLight: '#FFD37A',
  accentDark: '#D2941F',
  accentSoft: 'rgba(245, 185, 66, 0.15)',
  accentGradient: ['#FFD37A', '#E5A32C'],

  secondary: '#8FD3C4',
  secondarySoft: 'rgba(143, 211, 196, 0.14)',

  success: '#7ED9A6',
  warning: '#F5B942',
  danger: '#F0756E',
  dangerSoft: 'rgba(240, 117, 110, 0.15)',

  highlight: 'rgba(245, 185, 66, 0.26)',
  highlightActive: 'rgba(255, 211, 122, 0.55)',

  overlay: 'rgba(3, 3, 4, 0.74)',
  shadowColor: '#000000',
  glow: 'rgba(245, 185, 66, 0.18)',
};

/** Daytime cat: warm cream, rose and a teal collar. */
export const nekoColors: ThemeColors = {
  background: '#FFF9F4',
  backgroundGradient: ['#FFDCE9', '#FFF9F4', '#FFEEDC'],
  surface: '#FFFFFF',
  surfaceElevated: '#FFF3F0',
  surfaceSunken: '#FAEDE6',

  textPrimary: '#42303A',
  textSecondary: '#7C6270',
  textTertiary: '#907A86',
  textOnAccent: '#FFFFFF',

  border: '#F6E0DC',
  borderStrong: '#E9C6C2',

  accent: '#E2588E',
  accentLight: '#F793B8',
  accentDark: '#B93D6E',
  accentSoft: 'rgba(226, 88, 142, 0.12)',
  accentGradient: ['#F27BA8', '#C9457B'],

  secondary: '#4FA99A',
  secondarySoft: 'rgba(79, 169, 154, 0.14)',

  success: '#4A9E7C',
  warning: '#C98A22',
  danger: '#D9534F',
  dangerSoft: 'rgba(217, 83, 79, 0.12)',

  highlight: 'rgba(247, 147, 184, 0.42)',
  highlightActive: 'rgba(226, 88, 142, 0.55)',

  overlay: 'rgba(66, 48, 58, 0.42)',
  shadowColor: '#C79AA6',
  glow: 'rgba(247, 147, 184, 0.48)',
};

export const lavenderColors: ThemeColors = {
  background: '#F6F5FF',
  backgroundGradient: ['#EDEAFF', '#F6F5FF', '#FBF3F7'],
  surface: '#FFFFFF',
  surfaceElevated: '#F1EEFF',
  surfaceSunken: '#E9E5FB',

  textPrimary: '#2A2440',
  textSecondary: '#5B5380',
  textTertiary: '#797197',
  textOnAccent: '#FFFFFF',

  border: '#E1DCF7',
  borderStrong: '#C8BFEE',

  accent: '#6C5CE0',
  accentLight: '#9B8CF5',
  accentDark: '#4B3EB4',
  accentSoft: 'rgba(108, 92, 224, 0.12)',
  accentGradient: ['#8B7BEE', '#5647C4'],

  secondary: '#DE7448',
  secondarySoft: 'rgba(222, 116, 72, 0.14)',

  success: '#3F9E76',
  warning: '#C08A21',
  danger: '#D24C5F',
  dangerSoft: 'rgba(210, 76, 95, 0.12)',

  highlight: 'rgba(155, 140, 245, 0.36)',
  highlightActive: 'rgba(108, 92, 224, 0.55)',

  overlay: 'rgba(24, 20, 44, 0.44)',
  shadowColor: '#9188C7',
  glow: 'rgba(155, 140, 245, 0.45)',
};
