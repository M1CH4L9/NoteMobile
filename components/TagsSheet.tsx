import { MaterialIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

type TagsSheetProps = {
  visible: boolean;
  /** Comma-separated, matching how tags round-trip through the frontmatter. */
  value: string;
  onChangeText: (value: string) => void;
  onClose: () => void;
  /** Tags already used in other notes, offered as one-tap suggestions. */
  suggestions?: string[];
};

function parseTags(value: string) {
  return [...new Set(value.split(',').map((tag) => tag.trim()).filter(Boolean))];
}

export function TagsSheet({
  visible,
  value,
  onChangeText,
  onClose,
  suggestions = [],
}: TagsSheetProps) {
  const { theme } = useTheme();
  const [draft, setDraft] = useState('');

  const tags = useMemo(() => parseTags(value), [value]);
  const availableSuggestions = useMemo(
    () => suggestions.filter((tag) => !tags.includes(tag)).slice(0, 8),
    [suggestions, tags],
  );

  const commit = (next: string[]) => onChangeText(next.join(', '));

  const addTag = (tag: string) => {
    const clean = tag.trim().replace(/,/g, '');
    if (!clean || tags.includes(clean)) {
      setDraft('');
      return;
    }
    hapticLight();
    commit([...tags, clean]);
    setDraft('');
  };

  const removeTag = (tag: string) => {
    hapticLight();
    commit(tags.filter((item) => item !== tag));
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        pills: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.md,
        },
        pill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          backgroundColor: theme.colors.secondarySoft,
          borderRadius: theme.radii.full,
          paddingLeft: theme.spacing.md,
          paddingRight: theme.spacing.sm,
          paddingVertical: 7,
        },
        pillText: { ...theme.typography.bodyStrong, color: theme.colors.secondary },
        empty: {
          ...theme.typography.body,
          color: theme.colors.textTertiary,
          marginBottom: theme.spacing.md,
        },
        input: {
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          backgroundColor: theme.colors.surfaceSunken,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm + 2,
        },
        sectionLabel: {
          ...theme.typography.label,
          color: theme.colors.textTertiary,
          textTransform: 'uppercase',
          marginTop: theme.spacing.lg,
          marginBottom: theme.spacing.sm,
        },
        suggestion: {
          borderRadius: theme.radii.full,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: 7,
        },
        suggestionText: { ...theme.typography.caption, color: theme.colors.textSecondary },
      }),
    [theme],
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Tagi"
      subtitle="Pogrupuj notatki, żeby szybciej je znaleźć">
      {tags.length > 0 ? (
        <View style={styles.pills}>
          {tags.map((tag) => (
            <ScalePressable
              key={tag}
              onPress={() => removeTag(tag)}
              scaleTo={0.93}
              accessibilityRole="button"
              accessibilityLabel={`Usuń tag ${tag}`}
              style={styles.pill}>
              <Text style={styles.pillText}>{tag}</Text>
              <MaterialIcons name="close" size={15} color={theme.colors.secondary} />
            </ScalePressable>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>Brak tagów. Dodaj pierwszy poniżej.</Text>
      )}

      <TextInput
        value={draft}
        onChangeText={(text) => {
          // Typing a comma is the natural "done with this tag" signal.
          if (text.includes(',')) {
            addTag(text.replace(/,/g, ''));
            return;
          }
          setDraft(text);
        }}
        onSubmitEditing={() => addTag(draft)}
        placeholder="Dodaj tag i naciśnij Enter"
        placeholderTextColor={theme.colors.textTertiary}
        style={styles.input}
        autoCapitalize="none"
        returnKeyType="done"
        blurOnSubmit={false}
        selectionColor={theme.colors.accentLight}
        cursorColor={theme.colors.accent}
        accessibilityLabel="Nowy tag"
      />

      {availableSuggestions.length > 0 ? (
        <>
          <Text style={styles.sectionLabel}>Użyte wcześniej</Text>
          <View style={styles.pills}>
            {availableSuggestions.map((tag) => (
              <ScalePressable
                key={tag}
                onPress={() => addTag(tag)}
                scaleTo={0.93}
                accessibilityRole="button"
                accessibilityLabel={`Dodaj tag ${tag}`}
                style={styles.suggestion}>
                <Text style={styles.suggestionText}>{tag}</Text>
              </ScalePressable>
            ))}
          </View>
        </>
      ) : null}
    </BottomSheet>
  );
}
