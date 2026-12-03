import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { HighlightedText } from '@/components/HighlightedText';
import { IconButton } from '@/components/ui/IconButton';
import {
  SaveIndicator,
  SAVE_INDICATOR_SIZE,
  type SaveState,
} from '@/components/ui/SaveIndicator';
import { useTheme } from '@/lib/theme/ThemeContext';

type NoteScreenHeaderProps = {
  /** Back + readonly title only — used during the native stack transition. */
  light?: boolean;
  title: string;
  isPinned: boolean;
  tagCount?: number;
  searchActive?: boolean;
  searchQuery?: string;
  titleHighlight?: { start: number; end: number } | null;
  saveState?: SaveState;
  onChangeTitle: (title: string) => void;
  onPressTitle?: () => void;
  onSearch: () => void;
  onPin: () => void;
  onMore: () => void;
};

/** Buttons are 38 rather than the default 42 — the title needs every dp. */
const BUTTON_SIZE = 38;

/**
 * Back, title, save badge, search, pin, overflow — all on one line, so the note
 * itself starts a full title-row higher up the screen than it used to.
 *
 * The title is single-line by necessity: with four buttons and the save badge
 * it gets roughly 140dp on a 360dp phone. Tapping it focuses the input, which
 * scrolls horizontally, so long titles stay fully editable.
 */
export function NoteScreenHeader({
  light = false,
  title,
  isPinned,
  tagCount = 0,
  searchActive = false,
  searchQuery = '',
  titleHighlight,
  saveState = 'idle',
  onChangeTitle,
  onPressTitle,
  onSearch,
  onPin,
  onMore,
}: NoteScreenHeaderProps) {
  const router = useRouter();
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: theme.spacing.xs,
          minHeight: 44,
        },
        button: {
          width: BUTTON_SIZE,
          height: BUTTON_SIZE,
        },
        // flexShrink lets the title give way rather than pushing the buttons off.
        titleSlot: {
          flex: 1,
          flexShrink: 1,
          marginLeft: theme.spacing.xs,
          marginRight: theme.spacing.sm,
        },
        titleReadonly: {
          ...theme.typography.title,
          color: theme.colors.textPrimary,
        },
        // Fixed slot — opacity fades only; layout width never changes.
        saveSlot: {
          width: SAVE_INDICATOR_SIZE,
          height: SAVE_INDICATOR_SIZE,
          marginRight: theme.spacing.xs,
        },
        backButton: {
          width: BUTTON_SIZE,
          height: BUTTON_SIZE,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [theme],
  );

  if (light) {
    return (
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Wróć do listy notatek"
          hitSlop={8}
          style={styles.backButton}
          onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={21} color={theme.colors.accent} />
        </Pressable>
        <Text style={[styles.titleReadonly, styles.titleSlot]} numberOfLines={1}>
          {title}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <IconButton
        icon="arrow-back"
        label="Wróć do listy notatek"
        tone="accent"
        size={21}
        style={styles.button}
        onPress={() => router.back()}
      />

      <View style={styles.titleSlot}>
        {searchActive ? (
          <Pressable onPress={onPressTitle}>
            <HighlightedText
              text={title}
              searchQuery={searchQuery}
              activeHighlight={titleHighlight ?? undefined}
              style={styles.titleReadonly}
              numberOfLines={1}
            />
          </Pressable>
        ) : (
          <NoteTitleInput value={title} onChangeText={onChangeTitle} />
        )}
      </View>

      <View style={styles.saveSlot} pointerEvents="none">
        <SaveIndicator state={saveState} />
      </View>
      <IconButton
        icon="search"
        label="Szukaj w notatce"
        active={searchActive}
        size={21}
        style={styles.button}
        onPress={onSearch}
      />
      <IconButton
        icon="push-pin"
        label={isPinned ? 'Odepnij notatkę' : 'Przypnij notatkę'}
        active={isPinned}
        size={21}
        style={styles.button}
        onPress={onPin}
      />
      <IconButton
        icon="more-horiz"
        label="Więcej opcji"
        badge={tagCount}
        size={21}
        style={styles.button}
        onPress={onMore}
      />
    </View>
  );
}

export function NoteTitleInput({
  value,
  onChangeText,
  selection,
}: {
  value: string;
  onChangeText: (text: string) => void;
  selection?: { start: number; end: number };
}) {
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...theme.typography.title,
          color: theme.colors.textPrimary,
          padding: 0,
        },
      }),
    [theme],
  );

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      selection={selection}
      placeholder="Tytuł notatki"
      placeholderTextColor={theme.colors.textTertiary}
      style={styles.title}
      selectionColor={theme.colors.accentLight}
      cursorColor={theme.colors.accent}
      accessibilityLabel="Tytuł notatki"
    />
  );
}
