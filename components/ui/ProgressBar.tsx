import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { useTheme } from '@/lib/theme/ThemeContext';

type ProgressBarProps = {
  /** 0–1. Ignored when `countdownMs` is set. */
  progress?: number;
  /** Drains from full to empty over this many milliseconds. */
  countdownMs?: number;
  color?: string;
  height?: number;
};

/** Thin track used for the undo countdown and checklist completion. */
export function ProgressBar({ progress = 0, countdownMs, color, height = 3 }: ProgressBarProps) {
  const { theme } = useTheme();
  const value = useSharedValue(countdownMs ? 1 : progress);

  const mounted = useRef(false);

  useEffect(() => {
    // A countdown is *meant* to start on mount — that is the whole feature.
    if (countdownMs) {
      value.value = 1;
      value.value = withTiming(0, { duration: countdownMs, easing: Easing.linear });
      return;
    }

    // A progress bar is not. `value` is already seeded to `progress`, so the
    // first run would animate from a number to itself, scheduling a 260ms
    // timing per checklist while the note screen was still sliding in.
    if (!mounted.current) {
      mounted.current = true;
      value.value = progress;
      return;
    }

    value.value = withTiming(progress, { duration: 260 });
  }, [countdownMs, progress, value]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, value.value)) * 100}%`,
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        track: {
          height,
          borderRadius: theme.radii.full,
          backgroundColor: theme.colors.surfaceSunken,
          overflow: 'hidden',
        },
        fill: {
          height: '100%',
          borderRadius: theme.radii.full,
          backgroundColor: color ?? theme.colors.accent,
        },
      }),
    [color, height, theme],
  );

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}
