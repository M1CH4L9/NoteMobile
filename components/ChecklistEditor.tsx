import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';
import DraggableFlatList, {
  ScaleDecorator,
  type RenderItemParams,
} from 'react-native-draggable-flatlist';

import { HighlightedText } from '@/components/HighlightedText';
import { AnimatedCheckbox } from '@/components/ui/AnimatedCheckbox';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { scrollElementIntoView } from '@/lib/editor/scrollIntoView';
import { addTaskToCalendar } from '@/lib/calendar/events';
import { taskHasDate } from '@/lib/calendar/parseDate';
import { hapticLight, hapticMedium, hapticSuccess } from '@/lib/haptics';
import type { TaskItem } from '@/lib/markdown/tasks';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { ScrollView } from 'react-native';

export type ChecklistSearchHighlight = {
  field: 'title' | 'task';
  taskId?: string;
  start: number;
  end: number;
};

type ChecklistEditorProps = {
  title: string;
  tasks: TaskItem[];
  searchQuery?: string;
  searchHighlight?: ChecklistSearchHighlight | null;
  scrollViewRef?: RefObject<ScrollView | null>;
  contentRef?: RefObject<View | null>;
  scrollYRef?: React.MutableRefObject<number>;
  scrollViewportHeight?: number;
  keyboardHeight?: number;
  onTitleChange: (title: string) => void;
  onReorder: (tasks: TaskItem[]) => void;
  onToggle: (index: number) => void;
  onChangeText: (index: number, text: string) => void;
  /** Both return the new task's id so it can be focused once it mounts. */
  onAdd: () => string | null;
  onSplitTask: (index: number, text: string) => string | null;
  onRemove: (index: number) => void;
  onRemoveSection: () => void;
  noteTitle?: string;
  onRequestEdit?: () => void;
  startInEditMode?: boolean;
  readOnly?: boolean;
};

export function ChecklistEditor({
  title,
  tasks,
  searchQuery,
  searchHighlight = null,
  scrollViewRef,
  contentRef,
  scrollYRef,
  scrollViewportHeight = 0,
  keyboardHeight = 0,
  onTitleChange,
  onReorder,
  onToggle,
  onChangeText,
  onAdd,
  onSplitTask,
  onRemove,
  onRemoveSection,
  noteTitle,
  onRequestEdit,
  startInEditMode = false,
  readOnly = false,
}: ChecklistEditorProps) {
  const { theme } = useTheme();
  const [editMode, setEditMode] = useState(startInEditMode && !readOnly);
  const inputRefs = useRef<Record<string, TextInput | null>>({});
  const sectionRef = useRef<View>(null);
  const activeMatchRef = useRef<View>(null);
  const pendingFocusTaskId = useRef<string | null>(null);

  const focusTask = useCallback(
    (index: number) => {
      const task = tasks[index];
      if (!task) return;
      setTimeout(() => inputRefs.current[task.id]?.focus(), 40);
    },
    [tasks],
  );

  /**
   * Focus by id, the moment the row actually exists. Splitting a task used to
   * focus `tasks[index + 1]` from the pre-split array on a fixed timeout, which
   * either raced the render or landed on the row below the intended one — the
   * "teleporting" when adding lines with Enter.
   */
  useEffect(() => {
    const id = pendingFocusTaskId.current;
    if (!id) return;

    const input = inputRefs.current[id];
    if (!input) return;

    pendingFocusTaskId.current = null;
    input.focus();
  }, [tasks]);

  useEffect(() => {
    if (!startInEditMode || readOnly) return;
    setEditMode(true);
    const timer = setTimeout(() => focusTask(0), 150);
    return () => clearTimeout(timer);
  }, [focusTask, readOnly, startInEditMode]);

  useEffect(() => {
    if (readOnly) {
      setEditMode(false);
    }
  }, [readOnly]);

  const handleTaskTextChange = useCallback(
    (index: number, text: string) => {
      // Enter arrives as a newline inside the value. Split in one update — doing
      // the edit and the insert as two calls meant the second overwrote the first.
      if (text.includes('\n')) {
        pendingFocusTaskId.current = onSplitTask(index, text);
        return;
      }
      onChangeText(index, text);
    },
    [onChangeText, onSplitTask],
  );

  const handleTaskKeyPress = useCallback(
    (index: number, text: string) =>
      (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
        if (event.nativeEvent.key !== 'Backspace' || text !== '') return;
        if (index === 0) return;

        pendingFocusTaskId.current = tasks[index - 1]?.id ?? null;
        onRemove(index);
      },
    [onRemove, tasks],
  );

  const doneCount = useMemo(() => tasks.filter((task) => task.checked).length, [tasks]);

  const titleHighlight =
    searchHighlight?.field === 'title'
      ? { start: searchHighlight.start, end: searchHighlight.end }
      : undefined;

  const handleAddToCalendar = useCallback(
    async (taskText: string) => {
      try {
        hapticMedium();
        await addTaskToCalendar(taskText, noteTitle);
        hapticSuccess();
        Alert.alert('Dodano do kalendarza', 'Wydarzenie zostało zapisane w kalendarzu telefonu.');
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Nie udało się dodać do kalendarza.';
        Alert.alert('Kalendarz', message);
      }
    },
    [noteTitle],
  );

  const reportMatchLayout = useCallback(() => {
    if (!scrollViewRef || !contentRef || !scrollYRef || !activeMatchRef.current) return;
    scrollElementIntoView(scrollViewRef, contentRef, activeMatchRef, scrollYRef, {
      viewportHeight: scrollViewportHeight,
      keyboardHeight,
      marginTop: 96,
      marginBottom: 32,
    });
  }, [contentRef, keyboardHeight, scrollViewRef, scrollViewportHeight, scrollYRef]);

  useLayoutEffect(() => {
    if (!searchHighlight || !scrollViewRef) return;
    reportMatchLayout();
    const timers = [120, 280, 520].map((delay) => setTimeout(reportMatchLayout, delay));
    return () => timers.forEach(clearTimeout);
  }, [reportMatchLayout, scrollViewRef, searchHighlight, tasks]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        section: {
          marginVertical: theme.spacing.sm,
        },
        sectionInner: {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: theme.colors.border,
          padding: theme.spacing.md,
          ...theme.elevation.e1,
        },
        sectionSearch: {
          borderColor: theme.colors.accent,
        },
        sectionHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
          marginBottom: theme.spacing.sm,
        },
        progressRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        progressTrack: { flex: 1 },
        progressText: {
          ...theme.typography.label,
          color: theme.colors.textTertiary,
        },
        progressTextDone: {
          color: theme.colors.success,
        },
        sectionTitle: {
          ...theme.typography.subtitle,
          color: theme.colors.textPrimary,
          flex: 1,
        },
        titleAnchor: {
          flex: 1,
        },
        titleInput: {
          ...theme.typography.subtitle,
          color: theme.colors.textPrimary,
          flex: 1,
          padding: 0,
          margin: 0,
        },
        headerAction: {
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.xs,
        },
        headerActionText: {
          ...theme.typography.caption,
          color: theme.colors.accent,
          fontWeight: '700',
        },
        removeSectionText: {
          ...theme.typography.caption,
          color: theme.colors.danger,
          fontWeight: '600',
        },
        row: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          borderRadius: theme.radii.sm,
        },
        rowActive: {
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.accent,
        },
        rowSearch: {
          borderWidth: 1,
          borderColor: theme.colors.accent,
          borderRadius: theme.radii.sm,
        },
        dragHandle: {
          paddingTop: 2,
          paddingRight: theme.spacing.xs,
        },
        checkboxHit: {
          paddingTop: 2,
          paddingRight: 2,
        },
        input: {
          flex: 1,
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          padding: 0,
        },
        taskText: {
          flex: 1,
          ...theme.typography.body,
          color: theme.colors.textPrimary,
          paddingTop: 1,
        },
        inputChecked: {
          color: theme.colors.textTertiary,
          textDecorationLine: 'line-through',
        },
        removeButton: {
          padding: theme.spacing.xs,
          marginTop: 2,
        },
        calendarButton: {
          padding: theme.spacing.xs,
          marginTop: 2,
        },
        addRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
          paddingTop: theme.spacing.sm,
        },
        addText: {
          ...theme.typography.body,
          color: theme.colors.accent,
        },
      }),
    [theme],
  );

  /**
   * One row, shared by both list paths below. `drag` is only supplied by the
   * draggable path — its presence is what decides whether the handle is drawn,
   * which also keeps TypeScript honest about calling it.
   */
  const renderRow = useCallback(
    (item: TaskItem, index: number, drag?: () => void, isActive?: boolean) => {
      const taskHighlight =
        searchHighlight?.field === 'task' && searchHighlight.taskId === item.id
          ? { start: searchHighlight.start, end: searchHighlight.end }
          : undefined;

      return (
        <View
          key={item.id}
          ref={taskHighlight ? activeMatchRef : undefined}
          collapsable={false}
          style={[styles.row, isActive && styles.rowActive, taskHighlight && styles.rowSearch]}>
          {drag ? (
            <Pressable
              onLongPress={() => {
                hapticMedium();
                drag();
              }}
              delayLongPress={160}
              hitSlop={10}
              accessibilityLabel="Przeciągnij, aby zmienić kolejność"
              style={styles.dragHandle}>
              <MaterialIcons name="drag-handle" size={20} color={theme.colors.textSecondary} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              hapticLight();
              onToggle(index);
            }}
            style={styles.checkboxHit}
            hitSlop={10}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.checked }}
            accessibilityLabel={item.text || 'Puste zadanie'}>
            <AnimatedCheckbox checked={item.checked} size={22} />
          </Pressable>

          {editMode && !readOnly ? (
            <TextInput
              ref={(ref) => {
                inputRefs.current[item.id] = ref;
              }}
              value={item.text}
              onChangeText={(text) => handleTaskTextChange(index, text)}
              onKeyPress={handleTaskKeyPress(index, item.text)}
              placeholder="Zadanie..."
              placeholderTextColor={theme.colors.textTertiary}
              style={[styles.input, item.checked && styles.inputChecked]}
              multiline
              blurOnSubmit={false}
              selectionColor={theme.colors.accentLight}
              cursorColor={theme.colors.accent}
              selection={
                taskHighlight
                  ? { start: taskHighlight.start, end: taskHighlight.end }
                  : undefined
              }
            />
          ) : (
            /**
             * Unclamped on purpose. A `numberOfLines` here cut long tasks off
             * with an ellipsis that the edit-mode `TextInput` above does not
             * have, so reading your own task meant tapping "Edytuj".
             */
            <HighlightedText
              text={item.text}
              searchQuery={searchQuery}
              activeHighlight={taskHighlight}
              style={[styles.taskText, item.checked && styles.inputChecked]}
            />
          )}

          {!editMode && taskHasDate(item.text) ? (
            <Pressable
              onPress={() => {
                void handleAddToCalendar(item.text);
              }}
              hitSlop={8}
              style={styles.calendarButton}
              accessibilityRole="button"
              accessibilityLabel="Dodaj do kalendarza">
              <MaterialIcons name="event" size={18} color={theme.colors.accent} />
            </Pressable>
          ) : null}

          {editMode && !readOnly ? (
            <Pressable
              onPress={() => onRemove(index)}
              hitSlop={8}
              style={styles.removeButton}
              accessibilityRole="button"
              accessibilityLabel="Usuń zadanie">
              <MaterialIcons name="delete-outline" size={18} color={theme.colors.danger} />
            </Pressable>
          ) : null}
        </View>
      );
    },
    [
      editMode,
      handleAddToCalendar,
      handleTaskKeyPress,
      handleTaskTextChange,
      onRemove,
      onToggle,
      readOnly,
      searchHighlight,
      searchQuery,
      styles,
      theme.colors,
    ],
  );

  const renderDraggableItem = useCallback(
    ({ item, drag, isActive, getIndex }: RenderItemParams<TaskItem>) => {
      const index = getIndex();
      if (index === undefined) return null;

      return (
        <ScaleDecorator activeScale={1.03}>{renderRow(item, index, drag, isActive)}</ScaleDecorator>
      );
    },
    [renderRow],
  );

  if (tasks.length === 0) {
    return null;
  }

  return (
    <Pressable
      onPress={() => {
        if (readOnly) onRequestEdit?.();
      }}
      disabled={!readOnly}
      style={styles.section}>
      <View
        ref={sectionRef}
        collapsable={false}
        style={[styles.sectionInner, searchHighlight && styles.sectionSearch]}>
      <View style={styles.sectionHeader}>
        <MaterialIcons name="checklist" size={18} color={theme.colors.accent} />
        {editMode && !readOnly ? (
          <TextInput
            value={title}
            onChangeText={onTitleChange}
            placeholder="Nazwa checklisty"
            placeholderTextColor={theme.colors.textTertiary}
            style={styles.titleInput}
            multiline
            scrollEnabled={false}
            selection={
              titleHighlight
                ? { start: titleHighlight.start, end: titleHighlight.end }
                : undefined
            }
          />
        ) : (
          <View
            ref={titleHighlight ? activeMatchRef : undefined}
            collapsable={false}
            style={styles.titleAnchor}>
            <HighlightedText
              text={title.trim() || 'Checklista'}
              searchQuery={searchQuery}
              activeHighlight={titleHighlight}
              style={styles.sectionTitle}
            />
          </View>
        )}
        <Pressable
          onPress={() => {
            if (readOnly) return;
            hapticLight();
            setEditMode((value) => !value);
          }}
          hitSlop={8}
          style={styles.headerAction}>
          <Text style={styles.headerActionText}>{editMode ? 'Gotowe' : 'Edytuj'}</Text>
        </Pressable>
        {editMode && !readOnly ? (
          <Pressable onPress={onRemoveSection} hitSlop={8} style={styles.headerAction}>
            <Text style={styles.removeSectionText}>Usuń</Text>
          </Pressable>
        ) : null}
      </View>

      {tasks.length > 1 ? (
        <View style={styles.progressRow}>
          <View style={styles.progressTrack}>
            <ProgressBar
              progress={doneCount / tasks.length}
              color={doneCount === tasks.length ? theme.colors.success : theme.colors.accent}
              height={4}
            />
          </View>
          <Text
            style={[
              styles.progressText,
              doneCount === tasks.length && styles.progressTextDone,
            ]}>
            {doneCount}/{tasks.length}
          </Text>
        </View>
      ) : null}

      {/**
       * Dragging is only possible while editing, and `DraggableFlatList` is not
       * free: it wraps every checklist in gesture-handler and reanimated layers
       * plus a VirtualizedList nested inside the editor's ScrollView. Reading a
       * note shouldn't pay for a gesture it cannot perform — mounting it lazily
       * is most of what makes opening a checklist-heavy note feel immediate.
       */}
      {editMode && !readOnly ? (
        <DraggableFlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={renderDraggableItem}
          scrollEnabled={false}
          activationDistance={8}
          onDragEnd={({ data }) => {
            hapticLight();
            onReorder(data);
          }}
        />
      ) : (
        tasks.map((item, index) => renderRow(item, index))
      )}

      {editMode && !readOnly ? (
        <Pressable
          onPress={() => {
            hapticLight();
            pendingFocusTaskId.current = onAdd();
          }}
          style={styles.addRow}>
          <MaterialIcons name="add" size={18} color={theme.colors.accent} />
          <Text style={styles.addText}>Dodaj punkt</Text>
        </Pressable>
      ) : null}
      </View>
    </Pressable>
  );
}
