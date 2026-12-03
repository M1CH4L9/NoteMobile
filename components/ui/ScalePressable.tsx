import { memo, PropsWithChildren } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { spring } from '@/lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ScalePressableProps = PropsWithChildren<
  PressableProps & {
    style?: StyleProp<ViewStyle>;
    scaleTo?: number;
  }
>;

/** Pressable that dips slightly on touch. The whole app's press feedback. */
function ScalePressableBase({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...props
}: ScalePressableProps) {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...props}
      style={[animatedStyle, style]}
      onPressIn={(event) => {
        if (!reduceMotion) scale.value = withSpring(scaleTo, spring.snappy);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduceMotion) scale.value = withSpring(1, spring.snappy);
        onPressOut?.(event);
      }}>
      {children}
    </AnimatedPressable>
  );
}

export const ScalePressable = memo(ScalePressableBase);
