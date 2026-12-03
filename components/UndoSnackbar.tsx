import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProgressBar } from '@/components/ui/ProgressBar';
import { hapticLight } from '@/lib/haptics';
import { duration } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

type UndoSnackbarProps = {
  message: string;
  /** How long the undo window stays open, visualised by the draining bar. */
  timeoutMs: number;
  onUndo: () => void;
  onDismiss: () => void;
};

export function UndoSnackbar({
  message,
  timeoutMs,
  onUndo,
  onDismiss,
}: UndoSnackbarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          position: 'absolute',
          left: theme.spacing.md,
          right: theme.spacing.md,
          bottom: insets.bottom + theme.spacing.md + 76,
        },
        bar: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingTop: theme.spacing.sm + 2,
          paddingHorizontal: theme.spacing.md,
          paddingBottom: theme.spacing.sm,
          gap: theme.spacing.sm,
          ...theme.elevation.e2,
        },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
        },
        message: {
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          flex: 1,
        },
        undoButton: {
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          borderRadius: theme.radii.full,
          backgroundColor: theme.colors.accentSoft,
        },
        undoText: {
          ...theme.typography.bodyStrong,
          color: theme.colors.accent,
        },
      }),
    [insets.bottom, theme],
  );

  return (
    <Animated.View
      entering={FadeInDown.duration(duration.base)}
      exiting={FadeOutDown.duration(duration.fast)}
      style={styles.container}>
      <View style={styles.bar}>
        <View style={styles.row}>
          <MaterialIcons name="delete-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.message} numberOfLines={1}>
            {message}
          </Text>
          <Pressable
            onPress={() => {
              hapticLight();
              onUndo();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cofnij usunięcie"
            style={styles.undoButton}>
            <Text style={styles.undoText}>Cofnij</Text>
          </Pressable>
          <Pressable
            onPress={onDismiss}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Zamknij">
            <MaterialIcons name="close" size={18} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <ProgressBar countdownMs={timeoutMs} color={theme.colors.accent} height={2} />
      </View>
    </Animated.View>
  );
}
