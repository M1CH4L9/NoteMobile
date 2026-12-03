import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { duration, spring } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

/** Drag past this fraction of the sheet's height (or fling it) to dismiss. */
const DISMISS_RATIO = 0.32;
const DISMISS_VELOCITY = 900;

type BottomSheetProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** Let the body scroll when the content is taller than the sheet. */
  scrollable?: boolean;
}>;

/**
 * Mount gate. Everything expensive lives in `BottomSheetBody` below, so a sheet
 * that is merely *present* — and every screen keeps two or three of them around
 * permanently — costs one `useState` instead of three shared values, two gesture
 * objects, a scroll handler, two animated styles and a 13-rule stylesheet. That
 * setup used to run on the note screen's first render, in front of the push.
 *
 * The body stays mounted through its exit animation, which is why the flag is
 * cleared by the body itself rather than by `visible` going false.
 */
export function BottomSheet(props: BottomSheetProps) {
  const [mounted, setMounted] = useState(props.visible);
  const unmount = useCallback(() => setMounted(false), []);

  useEffect(() => {
    if (props.visible) setMounted(true);
  }, [props.visible]);

  if (!mounted) return null;

  return <BottomSheetBody {...props} onUnmount={unmount} />;
}

function BottomSheetBody({
  visible,
  onClose,
  title,
  subtitle,
  scrollable = false,
  children,
  onUnmount,
}: BottomSheetProps & { onUnmount: () => void }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(screenHeight * 0.5);
  const scrollOffset = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.value = withSpring(1, spring.gentle);
      return;
    }

    progress.value = withTiming(0, { duration: duration.fast }, (finished) => {
      if (finished) runOnJS(onUnmount)();
    });
  }, [onUnmount, progress, visible]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollOffset.value = event.contentOffset.y;
    },
  });

  /** Wraps the inner list so the drag and the scroll can run side by side. */
  const nativeScroll = useMemo(() => Gesture.Native(), []);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        // Let the list keep scrolling; the drag only takes over at the top.
        .simultaneousWithExternalGesture(nativeScroll)
        .activeOffsetY(10)
        .failOffsetX([-16, 16])
        .onUpdate((event) => {
          if (scrollOffset.value > 0 || event.translationY <= 0) return;
          progress.value = Math.max(0, 1 - event.translationY / sheetHeight.value);
        })
        .onEnd((event) => {
          if (scrollOffset.value > 0) return;

          const passedThreshold =
            event.translationY > sheetHeight.value * DISMISS_RATIO ||
            event.velocityY > DISMISS_VELOCITY;

          if (passedThreshold) {
            progress.value = withTiming(0, { duration: duration.fast });
            runOnJS(onClose)();
          } else {
            progress.value = withSpring(1, spring.gentle);
          }
        }),
    [nativeScroll, onClose, progress, scrollOffset, sheetHeight],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * sheetHeight.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, justifyContent: 'flex-end' },
        backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.overlay },
        sheet: {
          backgroundColor: theme.colors.surface,
          borderTopLeftRadius: theme.radii.xl,
          borderTopRightRadius: theme.radii.xl,
          borderTopWidth: 1,
          borderColor: theme.colors.border,
          paddingBottom: insets.bottom + theme.spacing.md,
          maxHeight: screenHeight * 0.88,
          ...theme.elevation.e3,
        },
        grabberArea: {
          alignItems: 'center',
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.sm,
        },
        grabber: {
          width: 44,
          height: 5,
          borderRadius: theme.radii.full,
          backgroundColor: theme.colors.borderStrong,
        },
        header: {
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
          gap: 2,
        },
        title: { ...theme.typography.title, color: theme.colors.textPrimary },
        subtitle: { ...theme.typography.caption, color: theme.colors.textSecondary },
        body: { paddingHorizontal: theme.spacing.lg },
        scrollContent: { paddingBottom: theme.spacing.sm },
      }),
    [insets.bottom, screenHeight, theme],
  );

  const body = <View style={styles.body}>{children}</View>;

  return (
    <Modal visible transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      {/* Gesture handlers do not work inside an RN Modal without their own root. */}
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Zamknij"
          />
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            style={[styles.sheet, sheetStyle]}
            onLayout={(event) => {
              sheetHeight.value = event.nativeEvent.layout.height;
            }}>
            <View style={styles.grabberArea}>
              <View style={styles.grabber} />
            </View>

            {title ? (
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
            ) : null}

            {scrollable ? (
              <GestureDetector gesture={nativeScroll}>
                <Animated.ScrollView
                  onScroll={scrollHandler}
                  scrollEventThrottle={16}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.scrollContent}>
                  {body}
                </Animated.ScrollView>
              </GestureDetector>
            ) : (
              body
            )}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}
