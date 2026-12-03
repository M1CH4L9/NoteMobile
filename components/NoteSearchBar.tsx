import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/lib/theme/ThemeContext';
import { hapticLight } from '@/lib/haptics';

type NoteSearchBarProps = {
  visible: boolean;
  query: string;
  matchIndex: number;
  matchTotal: number;
  onChangeQuery: (value: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
};

/**
 * Mount gate — the bar is hidden almost always, and its 6-rule stylesheet plus
 * focus effect were being built on every note screen's first render, in front of
 * the push animation. See `BottomSheet` for the same pattern.
 */
export function NoteSearchBar(props: NoteSearchBarProps) {
  if (!props.visible) return null;
  return <NoteSearchBarBody {...props} />;
}

function NoteSearchBarBody({
  query,
  matchIndex,
  matchTotal,
  onChangeQuery,
  onPrev,
  onNext,
  onClose,
}: NoteSearchBarProps) {
  const { theme } = useTheme();
  const inputRef = useRef<TextInput>(null);

  // Mounted only while visible, so this is the open transition.
  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
        },
        input: {
          flex: 1,
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          paddingVertical: theme.spacing.xs,
          padding: 0,
        },
        counter: {
          ...theme.typography.caption,
          color: theme.colors.textSecondary,
          minWidth: 36,
          textAlign: 'center',
        },
        navButton: {
          width: 32,
          height: 32,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [theme],
  );

  const navigateMatch = (action: () => void) => {
    hapticLight();
    Keyboard.dismiss();
    setTimeout(action, 200);
  };

  const counter =
    matchTotal > 0 ? `${matchIndex + 1}/${matchTotal}` : query.trim() ? '0/0' : '';

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <MaterialIcons name="search" size={20} color={theme.colors.accent} />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={onChangeQuery}
          placeholder="Szukaj w notatce..."
          placeholderTextColor={theme.colors.textSecondary}
          style={styles.input}
          returnKeyType="search"
          selectionColor={theme.colors.accentLight}
          cursorColor={theme.colors.accent}
        />
        {counter ? <Text style={styles.counter}>{counter}</Text> : null}
        <Pressable
          onPress={() => navigateMatch(onPrev)}
          disabled={matchTotal === 0}
          style={styles.navButton}
          hitSlop={8}>
          <MaterialIcons
            name="keyboard-arrow-up"
            size={22}
            color={matchTotal > 0 ? theme.colors.textPrimary : theme.colors.textSecondary}
          />
        </Pressable>
        <Pressable
          onPress={() => navigateMatch(onNext)}
          disabled={matchTotal === 0}
          style={styles.navButton}
          hitSlop={8}>
          <MaterialIcons
            name="keyboard-arrow-down"
            size={22}
            color={matchTotal > 0 ? theme.colors.textPrimary : theme.colors.textSecondary}
          />
        </Pressable>
        <Pressable
          onPress={() => {
            hapticLight();
            onClose();
          }}
          style={styles.navButton}
          hitSlop={8}>
          <MaterialIcons name="close" size={22} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}
