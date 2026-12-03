import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

export type IconName = keyof typeof MaterialIcons.glyphMap;

type IconButtonProps = {
  icon: IconName;
  /** Required — these buttons are icon-only, so they carry no visible label. */
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  /** `plain` has no chrome, `surface` sits on a bordered tile, `soft` on an accent wash. */
  variant?: 'plain' | 'surface' | 'soft';
  tone?: 'default' | 'accent' | 'danger';
  active?: boolean;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Count rendered at the top-right corner; hidden when zero or undefined. */
  badge?: number;
};

export function IconButton({
  icon,
  label,
  onPress,
  onLongPress,
  variant = 'plain',
  tone = 'default',
  active = false,
  size = 22,
  disabled = false,
  style,
  badge,
}: IconButtonProps) {
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        base: {
          width: 42,
          height: 42,
          borderRadius: theme.radii.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        surface: {
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.border,
        },
        soft: {
          backgroundColor: theme.colors.accentSoft,
        },
        activeWash: {
          backgroundColor: theme.colors.accentSoft,
        },
        disabled: {
          opacity: 0.4,
        },
        badge: {
          position: 'absolute',
          top: 3,
          right: 2,
          minWidth: 18,
          height: 18,
          borderRadius: theme.radii.full,
          backgroundColor: theme.colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 4,
          borderWidth: 2,
          borderColor: theme.colors.background,
        },
        badgeText: {
          ...theme.typography.label,
          fontSize: 9.5,
          lineHeight: 12,
          letterSpacing: 0,
          color: theme.colors.textOnAccent,
        },
      }),
    [theme],
  );

  const color = (() => {
    if (tone === 'danger') return theme.colors.danger;
    if (tone === 'accent' || active) return theme.colors.accent;
    return theme.colors.textSecondary;
  })();

  return (
    <ScalePressable
      onPress={() => {
        hapticLight();
        onPress();
      }}
      onLongPress={onLongPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      style={[
        styles.base,
        variant === 'surface' && styles.surface,
        variant === 'soft' && styles.soft,
        variant === 'plain' && active && styles.activeWash,
        disabled && styles.disabled,
        style,
      ]}>
      <MaterialIcons name={icon} size={size} color={color} />
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </ScalePressable>
  );
}
