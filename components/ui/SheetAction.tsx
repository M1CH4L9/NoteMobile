import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '@/components/ui/IconButton';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

type SheetActionProps = {
  icon: IconName;
  label: string;
  hint?: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
};

/** One row in a bottom-sheet action menu. */
export function SheetAction({
  icon,
  label,
  hint,
  onPress,
  tone = 'default',
}: SheetActionProps) {
  const { theme } = useTheme();
  const isDanger = tone === 'danger';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          paddingVertical: theme.spacing.sm + 2,
        },
        iconWrap: {
          width: 40,
          height: 40,
          borderRadius: theme.radii.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDanger ? theme.colors.dangerSoft : theme.colors.accentSoft,
        },
        text: { flex: 1, gap: 1 },
        label: {
          ...theme.typography.bodyStrong,
          color: isDanger ? theme.colors.danger : theme.colors.textPrimary,
        },
        hint: { ...theme.typography.caption, color: theme.colors.textSecondary },
      }),
    [isDanger, theme],
  );

  return (
    <ScalePressable
      onPress={() => {
        hapticLight();
        onPress();
      }}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.row}>
      <View style={styles.iconWrap}>
        <MaterialIcons
          name={icon}
          size={21}
          color={isDanger ? theme.colors.danger : theme.colors.accent}
        />
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
    </ScalePressable>
  );
}
