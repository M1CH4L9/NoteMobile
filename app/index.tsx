import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  InteractionManager,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { AnimatedNoteRow } from '@/components/AnimatedNoteRow';
import { PawGlyph } from '@/components/decor/PawGlyph';
import { FloatingActionButton } from '@/components/FloatingActionButton';
import { NoteActionsSheet } from '@/components/NoteActionsSheet';
import { Screen } from '@/components/Screen';
import { SettingsSheet } from '@/components/settings/SettingsSheet';
import { UndoSnackbar } from '@/components/UndoSnackbar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import { SheetAction } from '@/components/ui/SheetAction';
import {
  createNote,
  deleteNote,
  duplicateNote,
  getAllNotes,
  restoreNote,
  searchNotes,
  sortNotesInMemory,
  togglePinNote,
  type SortMode,
} from '@/lib/db/notes';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { duration } from '@/lib/motion';
import { extractTags, getAllTagsFromNotes } from '@/lib/markdown/frontmatter';
import { shareNoteAsPdf } from '@/lib/notes/pdf';
import {
  copyNoteToClipboard,
  importMarkdownFile,
  shareNoteAsMarkdown,
} from '@/lib/notes/share';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { Note } from '@/types/note';

const SEARCH_DEBOUNCE_MS = 220;
const UNDO_TIMEOUT_MS = 5000;
const HEADER_FADE_DISTANCE = 48;
const CHECKLIST_TEMPLATE = '# Nowa lista\n\n## Checklista\n- [ ] \n';

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList<ListRow>);

type ListRow =
  | { kind: 'note'; note: Note; position: number }
  | { kind: 'section'; label: string };

export default function NotesListScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('updated');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [pendingUndo, setPendingUndo] = useState<Note | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  const [staggerEnter, setStaggerEnter] = useState(true);
  const [restoredId, setRestoredId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [actionsNote, setActionsNote] = useState<Note | null>(null);
  // Layout transitions are expensive while scrolling — only arm them briefly
  // after a reorder (sort / tag / pin) so rows can glide into place.
  const [layoutEnabled, setLayoutEnabled] = useState(false);

  // Kept in refs so `loadNotes` stays referentially stable — otherwise every
  // keystroke would re-trigger the focus effect and double-load the list.
  const queryRef = useRef(query);
  const sortRef = useRef(sort);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const layoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollY = useSharedValue(0);

  const bumpLayout = useCallback(() => {
    setLayoutEnabled(true);
    if (layoutTimerRef.current) clearTimeout(layoutTimerRef.current);
    layoutTimerRef.current = setTimeout(() => setLayoutEnabled(false), duration.base + 80);
  }, []);

  const loadNotes = useCallback(async () => {
    const searchQuery = queryRef.current;
    const sortMode = sortRef.current;

    const fetchNotes = () =>
      searchQuery.trim() ? searchNotes(searchQuery, sortMode) : getAllNotes(sortMode);

    try {
      setNotes(await fetchNotes());
      setInitialLoadDone(true);
    } catch (error) {
      console.error('Failed to load notes:', error);
      try {
        const { resetDatabaseConnection } = await import('@/lib/db/database');
        await resetDatabaseConnection();
        setNotes(await fetchNotes());
        setInitialLoadDone(true);
      } catch (retryError) {
        console.error('Retry load failed:', retryError);
        Alert.alert('Błąd bazy danych', 'Nie udało się wczytać notatek. Zrestartuj Expo Go.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      // Wait out the note close slide so a list refresh does not blink chrome mid-transition.
      const task = InteractionManager.runAfterInteractions(() => {
        timer = setTimeout(() => {
          loadNotes();
        }, 450);
      });

      return () => {
        task.cancel();
        if (timer) clearTimeout(timer);
      };
    }, [loadNotes]),
  );

  useEffect(() => {
    if (!initialLoadDone || !staggerEnter) return;
    const timer = setTimeout(() => setStaggerEnter(false), 700);
    return () => clearTimeout(timer);
  }, [initialLoadDone, staggerEnter]);

  useEffect(() => {
    if (!restoredId) return;
    const timer = setTimeout(() => setRestoredId(null), 500);
    return () => clearTimeout(timer);
  }, [restoredId]);

  useEffect(
    () => () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (layoutTimerRef.current) clearTimeout(layoutTimerRef.current);
    },
    [],
  );

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      queryRef.current = value;

      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      searchTimerRef.current = setTimeout(loadNotes, SEARCH_DEBOUNCE_MS);
    },
    [loadNotes],
  );

  const handleSortChange = useCallback(
    (next: SortMode) => {
      setSort(next);
      sortRef.current = next;
      bumpLayout();
      loadNotes();
    },
    [bumpLayout, loadNotes],
  );

  const allTags = useMemo(() => getAllTagsFromNotes(notes), [notes]);

  const visibleNotes = useMemo(() => {
    if (!selectedTag) return notes;
    return notes.filter((note) => extractTags(note.content).includes(selectedTag));
  }, [notes, selectedTag]);

  /** Pinned notes get their own section, but only when there is something to compare against. */
  const rows = useMemo<ListRow[]>(() => {
    const pinned = visibleNotes.filter((note) => note.is_pinned === 1);
    const rest = visibleNotes.filter((note) => note.is_pinned !== 1);

    if (pinned.length === 0 || rest.length === 0) {
      return visibleNotes.map((note, position) => ({ kind: 'note', note, position }));
    }

    let position = 0;
    return [
      { kind: 'section', label: 'Przypięte' } as ListRow,
      ...pinned.map((note) => ({ kind: 'note', note, position: position++ }) as ListRow),
      { kind: 'section', label: 'Pozostałe' } as ListRow,
      ...rest.map((note) => ({ kind: 'note', note, position: position++ }) as ListRow),
    ];
  }, [visibleNotes]);

  const handleCreateNote = useCallback(
    async (content?: string) => {
      const note = await createNote(content);
      router.push(`/note/${note.id}`);
    },
    [router],
  );

  /**
   * Stable, and take the note as an argument — see `AnimatedNoteRowProps`. Built
   * inline in `renderItem` these were five fresh closures per row per render,
   * which meant no row in the list could ever skip a re-render.
   *
   * No sync parse here — that blocked the slide. Prefetch runs on the note
   * screen after the transition finishes.
   */
  const handleOpenNote = useCallback(
    (note: Note) => router.push(`/note/${note.id}`),
    [router],
  );

  const handleRowLongPress = useCallback((note: Note) => {
    hapticMedium();
    setActionsNote(note);
  }, []);

  const handleSwipeDeleteRequest = useCallback((note: Note) => {
    setDeletingIds((prev) => new Set(prev).add(note.id));
  }, []);

  const handleSwipeDeleteComplete = useCallback(async (note: Note) => {
    setDeletingIds((prev) => {
      const next = new Set(prev);
      next.delete(note.id);
      return next;
    });
    setNotes((prev) => prev.filter((item) => item.id !== note.id));
    await deleteNote(note.id);

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setPendingUndo(note);
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), UNDO_TIMEOUT_MS);
  }, []);

  const handleTogglePin = useCallback(
    async (note: Note) => {
      const updated = await togglePinNote(note.id);
      if (!updated) return;
      bumpLayout();
      setNotes((prev) =>
        sortNotesInMemory(
          prev.map((item) => (item.id === updated.id ? updated : item)),
          sortRef.current,
        ),
      );
    },
    [bumpLayout],
  );

  const handleDuplicate = useCallback(
    async (note: Note) => {
      try {
        await duplicateNote(note.id);
        hapticSuccess();
        bumpLayout();
        await loadNotes();
      } catch {
        Alert.alert('Błąd', 'Nie udało się zduplikować notatki.');
      }
    },
    [bumpLayout, loadNotes],
  );

  const runNoteExport = useCallback(
    async (note: Note, action: (note: Note) => Promise<unknown>, errorMessage: string) => {
      try {
        await action(note);
        hapticSuccess();
      } catch {
        Alert.alert('Błąd', errorMessage);
      }
    },
    [],
  );

  /**
   * Routed through the same request/complete pair the swipe uses, so a menu
   * delete still gets the slide-out animation and the undo snackbar.
   */
  const handleMenuDelete = useCallback(
    (note: Note) => {
      Alert.alert('Usuń notatkę', `Na pewno usunąć „${note.title}”?`, [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń',
          style: 'destructive',
          onPress: () => {
            hapticMedium();
            handleSwipeDeleteRequest(note);
          },
        },
      ]);
    },
    [handleSwipeDeleteRequest],
  );

  const handleUndoDelete = useCallback(async () => {
    if (!pendingUndo) return;

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const note = pendingUndo;
    setPendingUndo(null);

    await restoreNote(note);
    setRestoredId(note.id);
    bumpLayout();
    setNotes((prev) => sortNotesInMemory([...prev, note], sortRef.current));
    hapticSuccess();
  }, [bumpLayout, pendingUndo]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setPendingUndo(null);
  }, []);

  const handleImport = useCallback(async () => {
    try {
      const content = await importMarkdownFile();
      if (!content) return;
      await handleCreateNote(content);
    } catch {
      Alert.alert('Błąd', 'Nie udało się zaimportować pliku.');
    }
  }, [handleCreateNote]);

  // Opacity-only fade on the in-list title — no height animation, so the
  // FlashList viewport stays stable while scrolling.
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const listHeaderFadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, HEADER_FADE_DISTANCE],
      [1, 0.35],
      Extrapolation.CLAMP,
    ),
  }));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        headerRow: {
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.xs,
        },
        headerTitle: { ...theme.typography.display, color: theme.colors.textPrimary },
        headerCount: { ...theme.typography.caption, color: theme.colors.textTertiary },
        searchRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        // Without an explicit flexGrow the horizontal rail absorbs all the
        // leftover column height and its chips end up floating mid-band.
        filterRailScroll: {
          flexGrow: 0,
          flexShrink: 0,
        },
        filterRail: {
          gap: theme.spacing.sm,
          paddingRight: theme.spacing.md,
        },
        railDivider: {
          width: 1,
          height: 20,
          backgroundColor: theme.colors.border,
          marginHorizontal: theme.spacing.xs,
        },
        listWrapper: { flex: 1 },
        listContent: { paddingBottom: 120 },
        listHeader: {
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          paddingBottom: theme.spacing.sm,
        },
        sectionRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs + 2,
          marginBottom: theme.spacing.sm,
          marginTop: theme.spacing.xs,
        },
        sectionLabel: {
          ...theme.typography.label,
          color: theme.colors.textTertiary,
          textTransform: 'uppercase',
        },
        centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
      }),
    [theme],
  );

  const isFiltering = query.trim().length > 0 || selectedTag !== null;

  const noteCountLabel =
    notes.length === 0
      ? ''
      : `${notes.length} ${notes.length === 1 ? 'notatka' : 'notatek'}`;

  const listHeader = useMemo(
    () => (
      <Animated.View style={[styles.listHeader, listHeaderFadeStyle]}>
        <Text style={styles.headerTitle}>Notatki</Text>
        <Text style={styles.headerCount}>{noteCountLabel}</Text>
      </Animated.View>
    ),
    [listHeaderFadeStyle, noteCountLabel, styles.headerCount, styles.headerTitle, styles.listHeader],
  );

  const listExtraData = useMemo(
    () => ({ deletingIds, restoredId, staggerEnter, layoutEnabled }),
    [deletingIds, layoutEnabled, restoredId, staggerEnter],
  );

  const renderItem = useCallback(
    ({ item }: { item: ListRow }) => {
      if (item.kind === 'section') {
        return (
          <View style={styles.sectionRow}>
            {theme.personality.accentGlyph === 'paw' ? (
              <PawGlyph size={12} color={theme.colors.accent} opacity={0.8} />
            ) : null}
            <Text style={styles.sectionLabel}>{item.label}</Text>
          </View>
        );
      }

      return (
        <AnimatedNoteRow
          note={item.note}
          index={item.position}
          staggerEnter={staggerEnter}
          restoredEnter={item.note.id === restoredId}
          isDeleting={deletingIds.has(item.note.id)}
          enableLayout={layoutEnabled}
          onPress={handleOpenNote}
          onLongPress={handleRowLongPress}
          onDeleteRequest={handleSwipeDeleteRequest}
          onDeleteComplete={handleSwipeDeleteComplete}
          onTogglePin={handleTogglePin}
        />
      );
    },
    [
      deletingIds,
      handleOpenNote,
      handleRowLongPress,
      handleSwipeDeleteComplete,
      handleSwipeDeleteRequest,
      handleTogglePin,
      layoutEnabled,
      restoredId,
      staggerEnter,
      styles.sectionLabel,
      styles.sectionRow,
      theme.colors.accent,
      theme.personality.accentGlyph,
    ],
  );

  const showStaticTitle = loading && !initialLoadDone || rows.length === 0;

  return (
    <Screen>
      {showStaticTitle ? (
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Notatki</Text>
          <Text style={styles.headerCount}>{noteCountLabel}</Text>
        </View>
      ) : null}

      <View style={styles.searchRow}>
        <SearchField
          value={query}
          onChangeText={handleQueryChange}
          placeholder="Szukaj notatek..."
        />
        <IconButton
          icon="upload-file"
          label="Importuj plik Markdown"
          variant="surface"
          onPress={handleImport}
        />
        <IconButton
          icon="palette"
          label="Motyw i ustawienia"
          variant="surface"
          onPress={() => setSettingsOpen(true)}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRailScroll}
        contentContainerStyle={styles.filterRail}>
        <Chip
          label="Ostatnie"
          active={sort === 'updated'}
          onPress={() => handleSortChange('updated')}
        />
        <Chip label="A–Z" active={sort === 'alpha'} onPress={() => handleSortChange('alpha')} />

        {allTags.length > 0 ? (
          <>
            <View style={styles.railDivider} />
            {allTags.map((tag) => (
              <Chip
                key={tag}
                label={`#${tag}`}
                tone="secondary"
                active={selectedTag === tag}
                onPress={() => {
                  bumpLayout();
                  setSelectedTag(selectedTag === tag ? null : tag);
                }}
              />
            ))}
          </>
        ) : null}
      </ScrollView>

      {loading && !initialLoadDone ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.colors.accent} />
        </View>
      ) : rows.length === 0 ? (
        isFiltering ? (
          <EmptyState
            variant="search"
            title="Brak wyników"
            description={
              query.trim()
                ? `Nic nie pasuje do „${query.trim()}”. Spróbuj innego hasła.`
                : 'Żadna notatka nie ma tego tagu.'
            }
            actionLabel="Wyczyść filtry"
            actionIcon="filter-alt-off"
            onAction={() => {
              handleQueryChange('');
              setSelectedTag(null);
            }}
          />
        ) : (
          <EmptyState
            title="Pusto tutaj"
            description="Zapisz pierwszą myśl, listę zakupów albo plan dnia."
            actionLabel="Nowa notatka"
            actionIcon="add"
            onAction={() => handleCreateNote()}
          />
        )
      ) : (
        <View style={styles.listWrapper}>
          <AnimatedFlashList
            data={rows}
            extraData={listExtraData}
            keyExtractor={(item, index) =>
              item.kind === 'note' ? item.note.id : `section-${item.label}-${index}`
            }
            getItemType={(item) => item.kind}
            renderItem={renderItem}
            ListHeaderComponent={listHeader}
            renderScrollComponent={Animated.ScrollView}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="on-drag"
          />
        </View>
      )}

      <FloatingActionButton
        onPress={() => handleCreateNote()}
        onLongPress={() => setQuickActionsOpen(true)}
      />

      {pendingUndo ? (
        <UndoSnackbar
          message={`Usunięto „${pendingUndo.title}”`}
          timeoutMs={UNDO_TIMEOUT_MS}
          onUndo={handleUndoDelete}
          onDismiss={dismissUndo}
        />
      ) : null}

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <NoteActionsSheet
        note={actionsNote}
        onClose={() => setActionsNote(null)}
        onTogglePin={handleTogglePin}
        onDuplicate={handleDuplicate}
        onExportPdf={(note) =>
          runNoteExport(note, shareNoteAsPdf, 'Nie udało się wyeksportować notatki do PDF.')
        }
        onShareMarkdown={(note) =>
          runNoteExport(note, shareNoteAsMarkdown, 'Nie udało się udostępnić notatki.')
        }
        onCopyText={(note) =>
          runNoteExport(note, copyNoteToClipboard, 'Nie udało się skopiować notatki.')
        }
        onDelete={handleMenuDelete}
      />

      <BottomSheet
        visible={quickActionsOpen}
        onClose={() => setQuickActionsOpen(false)}
        title="Nowa notatka"
        subtitle="Od czego zaczynasz?">
        <SheetAction
          icon="notes"
          label="Pusta notatka"
          hint="Zwykły tekst z formatowaniem Markdown"
          onPress={() => {
            setQuickActionsOpen(false);
            handleCreateNote();
          }}
        />
        <SheetAction
          icon="checklist"
          label="Lista zadań"
          hint="Zaczyna od gotowej checklisty"
          onPress={() => {
            setQuickActionsOpen(false);
            handleCreateNote(CHECKLIST_TEMPLATE);
          }}
        />
        <SheetAction
          icon="upload-file"
          label="Importuj plik .md"
          hint="Wczytaj notatkę z pliku Markdown"
          onPress={() => {
            setQuickActionsOpen(false);
            handleImport();
          }}
        />
      </BottomSheet>
    </Screen>
  );
}
