import { MaterialIcons } from '@expo/vector-icons';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CatEars, earCardStyle } from '@/components/decor/CatEars';
import { PawGlyph } from '@/components/decor/PawGlyph';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { splitFrontmatter, tagsFromFrontmatter } from '@/lib/markdown/frontmatter';
import { countTasks } from '@/lib/markdown/tasks';
import { extractPreviewFromBody, formatRelativeDate } from '@/lib/markdown/parse';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { Note } from '@/types/note';

type NoteListItemProps = {
  note: Note;
  onPress: () => void;
  onLongPress?: () => void;
};


function NoteListItemBase({ note, onPress, onLongPress }: NoteListItemProps) {
  const { theme, resolvedCatEars } = useTheme();
  // One frontmatter split for both. `extractTags` and `extractPreview` each ran
  // the same backtracking regex over the note's full content, and both re-run on
  // every FlashList recycle.
  const { tags, preview } = useMemo(() => {
    const { frontmatter, body } = splitFrontmatter(note.content);
    return {
      tags: tagsFromFrontmatter(frontmatter),
      preview: extractPreviewFromBody(body),
    };
  }, [note.content]);
  const isPinned = note.is_pinned === 1;
  const tasks = useMemo(() => countTasks(note.content), [note.content]);
  // Was called bare in the JSX below, so it ran on every render of every row —
  // and for anything older than a week it builds a date formatter.
  const dateLabel = useMemo(() => formatRelativeDate(note.updated_at), [note.updated_at]);
  const tasksComplete = tasks.total > 0 && tasks.done === tasks.total;

  const { pinned: pinnedStyle, accentGlyph } = theme.personality;
  const earStyle = isPinned ? resolvedCatEars : null;
  // Memoised: this runs for every pinned row on every render otherwise.
  const earCard = useMemo(
    () => (earStyle ? earCardStyle(earStyle, theme.colors.accent) : null),
    [earStyle, theme.colors.accent],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        shell: {
          overflow: 'visible',
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          overflow: 'hidden',
          // No elevation shadow — per-row shadows are expensive while scrolling.
        },
        cardPinned: {
          borderColor: theme.colors.accentSoft,
        },
        // Accent spine on pinned notes — reads at a glance while scrolling.
        pinnedRail: {
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          backgroundColor: theme.colors.accent,
        },
        headerRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginBottom: 3,
        },
        title: {
          ...theme.typography.subtitle,
          color: theme.colors.textPrimary,
          flex: 1,
        },
        preview: {
          ...theme.typography.body,
          color: theme.colors.textSecondary,
        },
        footer: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.sm + 2,
        },
        date: {
          ...theme.typography.caption,
          color: theme.colors.textTertiary,
        },
        dot: {
          ...theme.typography.caption,
          color: theme.colors.textTertiary,
        },
        taskBadge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
        },
        // Colour lives in an inline style below. Keeping it here made the task
        // counts a dependency of the whole 14-rule sheet, so every FlashList
        // recycle rebuilt all of it mid-scroll.
        taskText: {
          ...theme.typography.caption,
        },
        taskTextDone: {
          color: theme.colors.success,
        },
        taskTextPending: {
          color: theme.colors.textTertiary,
        },
        tagsRow: {
          flexDirection: 'row',
          flexShrink: 1,
          gap: theme.spacing.xs,
          marginLeft: 'auto',
        },
        tag: {
          backgroundColor: theme.colors.secondarySoft,
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 3,
        },
        tagText: {
          ...theme.typography.label,
          fontSize: 11,
          color: theme.colors.secondary,
        },
      }),
    [theme],
  );

  return (
    // One pressable wraps ears + card so the whole “cat head” scales together.
    <ScalePressable
      onPress={onPress}
      onLongPress={onLongPress}
      // React Native's default. At the 220ms I had here, an ordinary unhurried
      // tap counted as a long press, so opening the note silently did nothing.
      delayLongPress={500}
      accessibilityRole="button"
      accessibilityLabel={`${note.title}${isPinned ? ', przypięta' : ''}`}
      accessibilityHint={onLongPress ? 'Przytrzymaj, aby zobaczyć więcej opcji' : undefined}
      style={styles.shell}>
      {earStyle ? (
        <CatEars
          variant={earStyle}
          surface={theme.colors.surface}
          border={theme.colors.border}
          accent={theme.colors.accent}
        />
      ) : null}

      <View
        style={[
          styles.card,
          isPinned && styles.cardPinned,
          earCard,
        ]}>
        {isPinned && pinnedStyle === 'rail' ? <View style={styles.pinnedRail} /> : null}

        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>
            {note.title}
          </Text>
          {isPinned ? (
            accentGlyph === 'paw' ? (
              <PawGlyph size={13} color={theme.colors.accent} />
            ) : (
              <MaterialIcons name="push-pin" size={14} color={theme.colors.accent} />
            )
          ) : null}
        </View>

        <Text style={styles.preview} numberOfLines={2}>
          {preview}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.date}>{dateLabel}</Text>

          {tasks.total > 0 ? (
            <>
              <Text style={styles.dot}>·</Text>
              <View style={styles.taskBadge}>
                <MaterialIcons
                  name={tasksComplete ? 'check-circle' : 'checklist'}
                  size={13}
                  color={tasksComplete ? theme.colors.success : theme.colors.textTertiary}
                />
                <Text
                  style={[
                    styles.taskText,
                    tasksComplete ? styles.taskTextDone : styles.taskTextPending,
                  ]}>
                  {tasks.done}/{tasks.total}
                </Text>
              </View>
            </>
          ) : null}

          {tags.length > 0 ? (
            <View style={styles.tagsRow}>
              {tags.slice(0, 2).map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </ScalePressable>
  );
}

export const NoteListItem = memo(NoteListItemBase);
