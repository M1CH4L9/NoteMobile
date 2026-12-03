import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from '@expo-google-fonts/nunito';
import {
  Quicksand_500Medium,
  Quicksand_600SemiBold,
  Quicksand_700Bold,
} from '@expo-google-fonts/quicksand';

/**
 * Font map handed to `useFonts` in the root layout.
 *
 * On Android a custom `fontFamily` does not synthesize weights, so every weight
 * we use has to be its own registered family. Typography roles therefore point
 * at a concrete family name and never set `fontWeight`.
 */
export const appFontMap = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Quicksand_500Medium,
  Quicksand_600SemiBold,
  Quicksand_700Bold,
};

export type FontStack = {
  regular: string;
  medium: string;
  semibold: string;
  bold: string;
};

const inter: FontStack = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

const nunito: FontStack = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
};

const quicksand: FontStack = {
  regular: 'Quicksand_500Medium',
  medium: 'Quicksand_500Medium',
  semibold: 'Quicksand_600SemiBold',
  bold: 'Quicksand_700Bold',
};

export type FontSet = {
  /** Headings, titles, numerals — carries the theme's personality. */
  display: FontStack;
  /** Long-form reading: note bodies, list previews, inputs. */
  body: FontStack;
};

/** Neutral, technical. Used by the two "pro" dark themes. */
export const proFonts: FontSet = { display: inter, body: inter };

/** Rounded and friendly headings over a warm humanist body face. */
export const softFonts: FontSet = { display: quicksand, body: nunito };
