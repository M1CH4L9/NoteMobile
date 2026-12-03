import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { pawPath } from '@/components/decor/glyphs';
import { duration, spring } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedSvg = Animated.createAnimatedComponent(Svg);

/** Length of the tick path below, rounded up so the dash fully hides it. */
const TICK_LENGTH = 22;
const TICK = 'M5 12.5 L10 17.5 L19 7.5';

type AnimatedCheckboxProps = {
  checked: boolean;
  size?: number;
};

/**
 * Checkbox whose box springs as it fills. The mark inside follows the active
 * theme: a tick that draws itself on, or a paw print that pounces in. Purely
 * visual — the caller owns the press target.
 */
export function AnimatedCheckbox({ checked, size = 22 }: AnimatedCheckboxProps) {
  const { theme } = useTheme();
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(checked ? 1 : 0);
  const isPaw = theme.personality.check === 'paw';

  /**
   * `pop` is already seeded to the right value, so animating on mount only ever
   * animates from a value to itself. Invisible, but it schedules one spring per
   * checkbox — a long checklist kicked off dozens of them exactly as the screen
   * was pushing in. Only real changes animate.
   */
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      pop.value = checked ? 1 : 0;
      return;
    }

    if (reduceMotion) {
      pop.value = checked ? 1 : 0;
      return;
    }
    pop.value = checked
      ? withSpring(1, spring.bouncy)
      : withTiming(0, { duration: duration.fast });
  }, [checked, pop, reduceMotion]);

  const progress = useDerivedValue(() => Math.max(0, Math.min(1, pop.value)));

  const boxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['rgba(0,0,0,0)', theme.colors.accent],
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.borderStrong, theme.colors.accent],
    ),
    transform: [{ scale: 0.88 + progress.value * 0.12 }],
  }));

  const tickProps = useAnimatedProps(() => ({
    strokeDashoffset: TICK_LENGTH * (1 - progress.value),
  }));

  // A filled paw can't be "drawn" with a dash offset, so it scales in instead.
  const pawStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.4 + progress.value * 0.6 }],
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        { width: size, height: size, borderRadius: theme.radii.xs, borderWidth: 2 },
        boxStyle,
      ]}>
      <View style={styles.mark}>
        {isPaw ? (
          <AnimatedSvg width="70%" height="70%" viewBox="0 0 100 100" style={pawStyle}>
            <Path d={pawPath} fill={theme.colors.textOnAccent} />
          </AnimatedSvg>
        ) : (
          <Svg width="100%" height="100%" viewBox="0 0 24 24">
            <AnimatedPath
              d={TICK}
              stroke={theme.colors.textOnAccent}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={TICK_LENGTH}
              animatedProps={tickProps}
            />
          </Svg>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mark: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
