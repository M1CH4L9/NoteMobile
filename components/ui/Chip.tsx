import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { duration } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

const AnimatedText = Animated.createAnimatedComponent(Text);

type ChipProps = {
  label: string;
  active?: boolean;
  onPress: () => void;
  /** Use the secondary hue instead of the accent — keeps tag filters distinct from sort. */
  tone?: 'accent' | 'secondary';
};

/**
 * Filter pill. The active state cross-fades rather than snapping, which matters
 * because these toggle constantly while browsing.
 */
export function Chip({ label, active = false, onPress, tone = 'accent' }: ChipProps) {
  const { theme } = useTheme();

  const progress = useDerivedValue(
    () => withTiming(active ? 1 : 0, { duration: duration.fast }),
    [active],
  );

  const activeColor = tone === 'secondary' ? theme.colors.secondary : theme.colors.accent;

  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.surface, activeColor],
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.border, activeColor],
    ),
  }));

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.textSecondary, theme.colors.textOnAccent],
    ),
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        chip: {
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 8,
          borderRadius: theme.radii.full,
          borderWidth: 1,
        },
        label: {
          ...theme.typography.label,
          fontSize: 12.5,
        },
      }),
    [theme],
  );

  return (
    <ScalePressable
      onPress={() => {
        hapticLight();
        onPress();
      }}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}>
      <Animated.View style={[styles.chip, containerStyle]}>
        <AnimatedText style={[styles.label, labelStyle]}>{label}</AnimatedText>
      </Animated.View>
    </ScalePressable>
  );
}
