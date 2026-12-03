import { MaterialIcons } from '@expo/vector-icons';
import { memo, useMemo, useRef } from 'react';
import { Animated as RNAnimated, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { NoteListItem } from '@/components/NoteListItem';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { Note } from '@/types/note';

type SwipeableNoteRowProps = {
  note: Note;
  onPress: () => void;
  onLongPress?: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  disabled?: boolean;
};

const ACTION_WIDTH = 84;

/**
 * Swipe left to delete, swipe right to pin. Class `Swipeable` is required here:
 * ReanimatedSwipeable ignores `failOffsetY`, which is what lets FlashList own
 * vertical scroll (see 488ee73).
 */
function SwipeableNoteRowBase({
  note,
  onPress,
  onLongPress,
  onDelete,
  onTogglePin,
  disabled = false,
}: SwipeableNoteRowProps) {
  const { theme } = useTheme();
  const swipeRef = useRef<Swipeable>(null);
  const isPinned = note.is_pinned === 1;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: { overflow: 'visible' },
        action: {
          width: ACTION_WIDTH,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 4,
          borderRadius: theme.radii.lg,
        },
        deleteAction: {
          backgroundColor: theme.colors.danger,
          marginLeft: theme.spacing.sm,
        },
        pinAction: {
          backgroundColor: theme.colors.accent,
          marginRight: theme.spacing.sm,
        },
        actionText: {
          ...theme.typography.label,
          color: theme.colors.textOnAccent,
        },
      }),
    [theme],
  );

  const renderAction = (
    progress: RNAnimated.AnimatedInterpolation<number>,
    kind: 'delete' | 'pin',
  ) => {
    const scale = progress.interpolate({
      inputRange: [0, 0.6, 1],
      outputRange: [0.4, 0.9, 1],
      extrapolate: 'clamp',
    });

    const isDelete = kind === 'delete';
    const label = isDelete ? 'Usuń' : isPinned ? 'Odepnij' : 'Przypnij';

    return (
      <RNAnimated.View
        style={[
          styles.action,
          isDelete ? styles.deleteAction : styles.pinAction,
          { transform: [{ scale }] },
        ]}>
        <MaterialIcons
          name={isDelete ? 'delete-outline' : 'push-pin'}
          size={22}
          color={theme.colors.textOnAccent}
        />
        <Text style={styles.actionText}>{label}</Text>
      </RNAnimated.View>
    );
  };

  return (
    <View style={styles.row}>
      <Swipeable
        ref={swipeRef}
        containerStyle={styles.row}
        childrenContainerStyle={styles.row}
        enabled={!disabled}
        friction={2}
        overshootLeft={false}
        overshootRight={false}
        activeOffsetX={[-24, 24]}
        failOffsetY={[-14, 14]}
        leftThreshold={52}
        rightThreshold={52}
        renderLeftActions={
          disabled ? undefined : (progress) => renderAction(progress, 'pin')
        }
        renderRightActions={
          disabled ? undefined : (progress) => renderAction(progress, 'delete')
        }
        onSwipeableOpen={(direction) => {
          if (disabled) return;

          if (direction === 'right') {
            hapticMedium();
            onDelete();
            return;
          }

          hapticSuccess();
          onTogglePin();
          swipeRef.current?.close();
        }}>
        <NoteListItem
          note={note}
          onPress={disabled ? () => {} : onPress}
          onLongPress={disabled ? undefined : onLongPress}
        />
      </Swipeable>
    </View>
  );
}

export const SwipeableNoteRow = memo(SwipeableNoteRowBase);
