import type { NavigationAction } from '@react-navigation/native';
import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * Same duration + curve as Android `slide_from_right`
 * (`config_mediumAnimTime` + AccelerateDecelerateInterpolator).
 */
const SLIDE_MS = 400;
const SLIDE_EASING = Easing.inOut(Easing.sin);

type NoteCloseTransitionProps = {
  children: ReactNode;
};

/**
 * Note is a transparentModal over the live list, so the homepage is already
 * painted underneath. On pop we slide this still-mounted tree off (no remount,
 * no overlay blink), then remove the route with `animation: 'none'` so native
 * does not run a second transition.
 */
export function NoteCloseTransition({ children }: NoteCloseTransitionProps) {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const closing = useRef(false);
  const allowRemove = useRef(false);

  const commitRemove = useCallback(
    (action: NavigationAction) => {
      allowRemove.current = true;
      navigation.setOptions({ animation: 'none' });
      navigation.dispatch(action);
      closing.current = false;
    },
    [navigation],
  );

  useEffect(() => {
    closing.current = false;
    allowRemove.current = false;
    translateX.value = 0;
    // Ensure push stays native after a previous close set `animation: 'none'`.
    navigation.setOptions({ animation: 'slide_from_right' });
  }, [navigation, translateX]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (event) => {
      if (allowRemove.current) {
        allowRemove.current = false;
        return;
      }
      event.preventDefault();
      if (closing.current) return;
      closing.current = true;

      const action = event.data.action;
      translateX.value = withTiming(
        width,
        { duration: SLIDE_MS, easing: SLIDE_EASING },
        (finished) => {
          if (finished) runOnJS(commitRemove)(action);
        },
      );
    });
    return unsubscribe;
  }, [commitRemove, navigation, translateX, width]);

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <Animated.View collapsable={false} style={[styles.fill, slideStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
