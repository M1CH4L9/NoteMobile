import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

export type FormatAction =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'heading'
  | 'bullet';

type EditorToolbarProps = {
  onFormat: (action: FormatAction) => void;
  onAddChecklist: () => void;
};

const FORMAT_ACTIONS: {
  id: FormatAction;
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
}[] = [
  { id: 'bold', icon: 'format-bold', label: 'Pogrubienie' },
  { id: 'italic', icon: 'format-italic', label: 'Kursywa' },
  { id: 'underline', icon: 'format-underlined', label: 'Podkreślenie' },
  { id: 'strikethrough', icon: 'format-strikethrough', label: 'Przekreślenie' },
  { id: 'heading', icon: 'title', label: 'Nagłówek' },
  { id: 'bullet', icon: 'format-list-bulleted', label: 'Lista punktowana' },
];

/**
 * Formatting bar permanently docked at the bottom of the editor. Wrapped by
 * `KeyboardStickyView` in the parent so it rides above the keyboard without
 * depending on window resize (unreliable on Android edge-to-edge).
 */
export function EditorToolbar({ onFormat, onAddChecklist }: EditorToolbarProps) {
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          // Must never absorb column space — it sizes to its buttons only.
          flexGrow: 0,
          flexShrink: 0,
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.full,
          borderWidth: 1,
          borderColor: theme.colors.border,
          marginTop: theme.spacing.sm,
          marginBottom: 0,
          ...theme.elevation.e2,
        },
        scroll: {
          flexGrow: 0,
          flexShrink: 0,
        },
        row: {
          gap: theme.spacing.xs,
          alignItems: 'center',
          paddingHorizontal: theme.spacing.xs + 2,
          paddingVertical: theme.spacing.xs + 1,
        },
        button: {
          width: 38,
          height: 38,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: theme.radii.full,
        },
        divider: {
          width: 1,
          height: 20,
          backgroundColor: theme.colors.border,
          marginHorizontal: theme.spacing.xs,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.row}
        keyboardShouldPersistTaps="always">
        {FORMAT_ACTIONS.map((action) => (
          <ScalePressable
            key={action.id}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={() => {
              hapticLight();
              onFormat(action.id);
            }}
            scaleTo={0.88}
            style={styles.button}>
            <MaterialIcons name={action.icon} size={19} color={theme.colors.textPrimary} />
          </ScalePressable>
        ))}

        <View style={styles.divider} />

        {/*
          Deliberately unfilled: an `accentSoft` pill is this design system's
          vocabulary for a *selected* row, and this is a plain insert action.
          The accent tint plus the "+" in the icon carry the emphasis instead.
        */}
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Dodaj checklistę"
          onPress={() => {
            hapticLight();
            onAddChecklist();
          }}
          scaleTo={0.88}
          style={styles.button}>
          <MaterialIcons name="playlist-add-check" size={21} color={theme.colors.accent} />
        </ScalePressable>
      </ScrollView>
    </View>
  );
}
