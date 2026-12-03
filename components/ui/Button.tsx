import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { ScalePressable } from '@/components/ui/ScalePressable';
import type { IconName } from '@/components/ui/IconButton';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  size = 'md',
  fullWidth = false,
  disabled = false,
  style,
}: ButtonProps) {
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        base: {
          borderRadius: theme.radii.full,
          overflow: 'hidden',
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        inner: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: size === 'lg' ? theme.spacing.lg : theme.spacing.md,
          paddingVertical: size === 'lg' ? 15 : 11,
        },
        secondary: {
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.borderStrong,
        },
        ghost: {
          backgroundColor: 'transparent',
        },
        danger: {
          backgroundColor: theme.colors.dangerSoft,
        },
        label: {
          ...theme.typography.subtitle,
          letterSpacing: 0.1,
        },
        disabled: {
          opacity: 0.45,
        },
      }),
    [fullWidth, size, theme],
  );

  const labelColor = (() => {
    switch (variant) {
      case 'primary':
        return theme.colors.textOnAccent;
      case 'danger':
        return theme.colors.danger;
      case 'ghost':
        return theme.colors.accent;
      default:
        return theme.colors.textPrimary;
    }
  })();

  const content = (
    <View style={styles.inner}>
      {icon ? <MaterialIcons name={icon} size={19} color={labelColor} /> : null}
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
    </View>
  );

  return (
    <ScalePressable
      onPress={() => {
        hapticLight();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        disabled && styles.disabled,
        variant === 'primary' && theme.elevation.e1,
        style,
      ]}>
      {variant === 'primary' ? (
        <LinearGradient
          colors={theme.colors.accentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </ScalePressable>
  );
}
