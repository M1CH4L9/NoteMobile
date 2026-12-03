import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { SwipeableNoteRow } from '@/components/SwipeableNoteRow';
import { duration, spring, staggerDelay } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { Note } from '@/types/note';

const SLIDE_OUT = Dimensions.get('window').width;
/** Only the first screenful is worth staggering; past that it just feels slow. */
const MAX_STAGGERED_ROWS = 12;

/**
 * Every handler takes the note rather than closing over it, so the list screen
 * can pass `useCallback`-stable functions. Closures built inline in `renderItem`
 * gave each row five new function identities per render, which defeated the
 * `memo` on this component *and* the one on `NoteListItem` — every row rebuilt
 * itself on every scroll recycle and every list state change.
 */
type AnimatedNoteRowProps = {
  note: Note;
  index: number;
  staggerEnter?: boolean;
  restoredEnter?: boolean;
  isDeleting?: boolean;
  /** Arm LinearTransition only while the list is reordering (sort/pin/filter). */
  enableLayout?: boolean;
  onPress: (note: Note) => void;
  onLongPress?: (note: Note) => void;
  onDeleteRequest: (note: Note) => void;
  onDeleteComplete: (note: Note) => void;
  onTogglePin: (note: Note) => void;
};

function AnimatedNoteRowBase({
  note,
  index,
  staggerEnter = false,
  restoredEnter = false,
  isDeleting = false,
  enableLayout = false,
  onPress,
  onLongPress,
  onDeleteRequest,
  onDeleteComplete,
  onTogglePin,
}: AnimatedNoteRowProps) {
  const { theme } = useTheme();
  const reduceMotion = useReducedMotion();
  const exitStarted = useRef(false);

  const opacity = useSharedValue(1);
  const translateX = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  // Bound to this row's note once. Stable as long as the parent's handlers are,
  // which is what lets the memoised subtree below actually bail out.
  const handlePress = useCallback(() => onPress(note), [note, onPress]);
  const handleLongPress = useMemo(
    () => (onLongPress ? () => onLongPress(note) : undefined),
    [note, onLongPress],
  );
  const handleDeleteRequest = useCallback(
    () => onDeleteRequest(note),
    [note, onDeleteRequest],
  );
  const handleDeleteComplete = useCallback(
    () => onDeleteComplete(note),
    [note, onDeleteComplete],
  );
  const handleTogglePin = useCallback(() => onTogglePin(note), [note, onTogglePin]);

  useEffect(() => {
    if (!isDeleting || exitStarted.current) return;
    exitStarted.current = true;

    if (reduceMotion) {
      handleDeleteComplete();
      return;
    }

    opacity.value = withTiming(0, { duration: duration.instant });
    translateX.value = withTiming(SLIDE_OUT, { duration: duration.fast }, (finished) => {
      if (finished) runOnJS(handleDeleteComplete)();
    });
  }, [handleDeleteComplete, isDeleting, opacity, reduceMotion, translateX]);

  const entering = useMemo(() => {
    if (reduceMotion) return undefined;
    if (restoredEnter) {
      return FadeInDown.springify().damping(spring.gentle.damping).stiffness(spring.gentle.stiffness);
    }
    if (staggerEnter && index < MAX_STAGGERED_ROWS) {
      return FadeInDown.delay(staggerDelay(index))
        .springify()
        .damping(spring.gentle.damping)
        .stiffness(spring.gentle.stiffness);
    }
    return undefined;
  }, [index, reduceMotion, restoredEnter, staggerEnter]);

  // Memoised so a re-render does not allocate a fresh layout config per row.
  const layout = useMemo(
    () =>
      !reduceMotion && enableLayout
        ? LinearTransition.duration(duration.base)
        : undefined,
    [enableLayout, reduceMotion],
  );

  const shellStyle = useMemo(
    () => [styles.shell, { marginBottom: theme.spacing.sm }, animatedStyle],
    [animatedStyle, theme.spacing.sm],
  );

  return (
    <Animated.View entering={entering} layout={layout} style={shellStyle}>
      <SwipeableNoteRow
        note={note}
        onPress={handlePress}
        onLongPress={handleLongPress}
        onDelete={handleDeleteRequest}
        onTogglePin={handleTogglePin}
        disabled={isDeleting}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { overflow: 'visible' },
});

export const AnimatedNoteRow = memo(AnimatedNoteRowBase);
