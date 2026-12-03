import { MaterialIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { hapticLight } from '@/lib/haptics';
import { duration } from '@/lib/motion';
import { useTheme } from '@/lib/theme/ThemeContext';

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);

  const progress = useDerivedValue(
    () => withTiming(focused ? 1 : 0, { duration: duration.fast }),
    [focused],
  );

  const wrapStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.border, theme.colors.accent],
    ),
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radii.full,
          borderWidth: 1.5,
          paddingHorizontal: theme.spacing.md,
          height: 44,
        },
        input: {
          flex: 1,
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          padding: 0,
        },
      }),
    [theme],
  );

  return (
    <Animated.View style={[styles.wrap, wrapStyle]}>
      <MaterialIcons
        name="search"
        size={20}
        color={focused ? theme.colors.accent : theme.colors.textTertiary}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textTertiary}
        style={styles.input}
        returnKeyType="search"
        selectionColor={theme.colors.accentLight}
        cursorColor={theme.colors.accent}
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => {
            hapticLight();
            onChangeText('');
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Wyczyść wyszukiwanie">
          <MaterialIcons name="cancel" size={18} color={theme.colors.textTertiary} />
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
