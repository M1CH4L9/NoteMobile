import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { duration } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

export type SaveState = 'idle' | 'saving' | 'saved';

type SaveIndicatorProps = {
  state: SaveState;
};

export const SAVE_INDICATOR_SIZE = 26;

/**
 * Tiny badge confirming the note is on disk. Only “saved” is shown — the brief
 * saving flash was noisy because autosave finishes almost instantly.
 * Idle/saving keep an invisible placeholder so the header slot never jumps.
 *
 * The fill is deliberately **opaque**. The previous version was accent text on a
 * translucent `accentSoft` wash, which put the accent hue on top of itself — and
 * it sits exactly where `ThemeBackdrop` paints the header glow, so on the pink
 * light themes (`sakura`, `neko`) it was pink-on-pink-on-pink at ~3:1. An opaque
 * surface takes both the wash and the glow out of the equation; the accent ring
 * then gives it a hard edge without shouting.
 */
export function SaveIndicator({ state }: SaveIndicatorProps) {
  const { theme } = useTheme();
  const visible = state === 'saved';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          width: SAVE_INDICATOR_SIZE,
          height: SAVE_INDICATOR_SIZE,
          borderRadius: theme.radii.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1.5,
          borderColor: theme.colors.accent,
          opacity: visible ? 1 : 0,
        },
      }),
    [theme, visible],
  );

  if (!visible) {
    return (
      <View
        style={styles.badge}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <MaterialIcons name="cloud-done" size={15} color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(duration.instant)}
      exiting={FadeOut.duration(duration.base)}
      style={styles.badge}
      accessibilityLabel="Zapisano"
      accessibilityLiveRegion="polite">
      <MaterialIcons name="cloud-done" size={15} color={theme.colors.accent} />
    </Animated.View>
  );
}
