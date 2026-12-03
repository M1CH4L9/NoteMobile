import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  InteractionManager,
  Keyboard,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { NoteCloseTransition } from '@/components/NoteCloseTransition';
import { NoteEditor } from '@/components/NoteEditor';
import { NoteScreenHeader } from '@/components/NoteScreenHeader';
import { NoteSearchBar } from '@/components/NoteSearchBar';
import { Screen } from '@/components/Screen';
import { TagsSheet } from '@/components/TagsSheet';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { SaveState } from '@/components/ui/SaveIndicator';
import { SheetAction } from '@/components/ui/SheetAction';
import {
  deleteNote,
  getAllNotes,
  getCachedNote,
  getNoteById,
  togglePinNote,
  updateNote,
} from '@/lib/db/notes';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { prefetchBlocks } from '@/lib/markdown/blockCache';
import { extractTags, getAllTagsFromNotes } from '@/lib/markdown/frontmatter';
import { setTitleInContent } from '@/lib/markdown/title';
import { shareNoteAsPdf } from '@/lib/notes/pdf';
import { copyNoteToClipboard, shareNoteAsMarkdown } from '@/lib/notes/share';
import { useTheme } from '@/lib/theme/ThemeContext';
import type { Note } from '@/types/note';

const TITLE_DEBOUNCE_MS = 350;
/** How long "Zapisano" lingers before fading out. */
const SAVED_BADGE_MS = 1400;

function countTags(tagString: string): number {
  return tagString.split(',').map((tag) => tag.trim()).filter(Boolean).length;
}

export default function NoteEditorScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  // Seeded synchronously from the list's cache so the header has something to
  // paint on its first frame — see `getCachedNote`.
  const [note, setNote] = useState<Note | null>(() => (id ? getCachedNote(id) : null));
  const [loading, setLoading] = useState(() => !(id && getCachedNote(id)));
  const [tagsInput, setTagsInput] = useState(() => {
    const cached = id ? getCachedNote(id) : null;
    return cached ? extractTags(cached.content).join(', ') : '';
  });
  /**
   * Heavy chrome (TextInput header + editor) waits until the native stack slide
   * finishes. Light header (back + Text title) paints during the transition.
   */
  const [contentReady, setContentReady] = useState(false);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatchIndex, setSearchMatchIndex] = useState(0);
  const [searchMatchTotal, setSearchMatchTotal] = useState(0);
  const [titleHighlight, setTitleHighlight] = useState<{ start: number; end: number } | null>(null);
  /**
   * What the user has actually typed, which is *not* always what is stored: an
   * empty title is persisted as "Bez tytułu" so the list has something to show,
   * and echoing that back into the field made it impossible to clear the title
   * and type a new one. Null until the first edit, then the field's source of
   * truth for the rest of the session.
   */
  const [titleDraft, setTitleDraft] = useState<string | null>(null);

  const titleDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteRef = useRef<Note | null>(null);
  const snapshotRef = useRef<Note | null>(null);
  noteRef.current = note;
  if (note) snapshotRef.current = note;

  const markSaved = useCallback(() => {
    setSaveState('saved');
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaveState('idle'), SAVED_BADGE_MS);
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
        errorText: { ...theme.typography.body, color: theme.colors.textSecondary },
        editorHost: { flex: 1 },
      }),
    [theme],
  );

  useEffect(() => {
    let active = true;

    async function load() {
      if (!id) return;
      const data = await getNoteById(id);
      if (!active) return;

      // The cache seeded this screen synchronously, and the row it came from is
      // almost always the row the database returns. Committing it anyway forced
      // a full re-render of the editor — and another parse of the note — right
      // in the middle of the push animation, for identical data.
      const current = noteRef.current;
      const unchanged =
        data &&
        current &&
        data.id === current.id &&
        data.updated_at === current.updated_at &&
        data.content === current.content &&
        data.title === current.title &&
        data.is_pinned === current.is_pinned;

      if (!unchanged) {
        setNote(data);
        if (data) setTagsInput(extractTags(data.content).join(', '));
      }
      setLoading(false);
    }

    load();

    // Tag suggestions read *every* note's full content, purely to populate a
    // sheet that may never be opened. Held back until the push animation has
    // finished — running it inline made opening a note stutter.
    const task = InteractionManager.runAfterInteractions(async () => {
      try {
        const all = await getAllNotes('updated');
        if (active) setTagSuggestions(getAllTagsFromNotes(all));
      } catch {
        // Suggestions are a nicety — a failure here must not block the editor.
      }
    });

    return () => {
      active = false;
      task.cancel();
    };
  }, [id]);

  useEffect(
    () => () => {
      if (titleDebounce.current) clearTimeout(titleDebounce.current);
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  useEffect(() => {
    setSearchMatchIndex(0);
  }, [searchQuery]);

  // Hold heavy chrome until the native stack slide finishes, then warm the block
  // cache and mount the full header + editor.
  useEffect(() => {
    setContentReady(false);
    const task = InteractionManager.runAfterInteractions(() => {
      const cached = id ? getCachedNote(id) : null;
      if (cached) prefetchBlocks(cached.id, cached.content);
      setContentReady(true);
    });
    return () => task.cancel();
  }, [id]);

  const handleSearchClose = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchMatchIndex(0);
    setSearchMatchTotal(0);
    setTitleHighlight(null);
  }, []);

  const handleSearchPrev = useCallback(() => {
    if (searchMatchTotal === 0) return;
    setSearchMatchIndex((prev) => (prev - 1 + searchMatchTotal) % searchMatchTotal);
  }, [searchMatchTotal]);

  const handleSearchNext = useCallback(() => {
    if (searchMatchTotal === 0) return;
    setSearchMatchIndex((prev) => (prev + 1) % searchMatchTotal);
  }, [searchMatchTotal]);

  const handleContentChange = useCallback(
    async (content: string) => {
      if (!id) return;

      try {
        setNote(await updateNote(id, { content }));
        markSaved();
      } catch (error) {
        console.error('Failed to save note:', error);
        try {
          const { resetDatabaseConnection } = await import('@/lib/db/database');
          await resetDatabaseConnection();
          setNote(await updateNote(id, { content }));
          markSaved();
        } catch (retryError) {
          console.error('Retry save failed:', retryError);
          setSaveState('idle');
          Alert.alert(
            'Błąd zapisu',
            'Nie udało się zapisać notatki. Zrestartuj aplikację w Expo Go.',
          );
        }
      }
    },
    [id, markSaved],
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      if (!id) return;

      setTitleDraft(title);
      setNote((prev) => (prev ? { ...prev, title } : prev));

      if (titleDebounce.current) clearTimeout(titleDebounce.current);
      titleDebounce.current = setTimeout(async () => {
        const current = noteRef.current;
        if (!current) return;

        const trimmed = title.trim() || 'Bez tytułu';
        const content = setTitleInContent(current.content, trimmed);
        setNote(await updateNote(id, { title: trimmed, content }));
        markSaved();
      }, TITLE_DEBOUNCE_MS);
    },
    [id, markSaved],
  );

  const handleTogglePin = useCallback(async () => {
    const current = snapshotRef.current;
    if (!current) return;

    setNote({ ...current, is_pinned: current.is_pinned ? 0 : 1 });
    hapticSuccess();

    const updated = await togglePinNote(current.id);
    if (updated) setNote(updated);
  }, []);

  const runExport = useCallback(
    async (action: (note: Note) => Promise<unknown>, errorMessage: string) => {
      const current = snapshotRef.current;
      if (!current) return;

      setMoreOpen(false);
      try {
        await action(current);
        hapticSuccess();
      } catch {
        Alert.alert('Błąd', errorMessage);
      }
    },
    [],
  );

  const handleDelete = useCallback(() => {
    const current = snapshotRef.current;
    if (!current) return;

    setMoreOpen(false);
    Alert.alert('Usuń notatkę', `Na pewno usunąć „${current.title}”?`, [
      { text: 'Anuluj', style: 'cancel' },
      {
        text: 'Usuń',
        style: 'destructive',
        onPress: async () => {
          hapticMedium();
          await deleteNote(current.id);
          router.back();
        },
      },
    ]);
  }, [router]);

  const displayNote = snapshotRef.current;
  // The draft wins once the user has touched the field — see `titleDraft`.
  const displayTitle = titleDraft ?? displayNote?.title ?? '';

  // One `Screen` for both states so the layout chrome stays stable during the
  // push (wallpaper itself lives once under `ThemedRoot`).
  if (!displayNote) {
    return (
      <NoteCloseTransition>
        <Screen collapsable={false} edgeToEdgeBottom opaque>
          <View style={styles.centered}>
            {loading ? (
              <ActivityIndicator color={theme.colors.accent} />
            ) : (
              <Text style={styles.errorText}>Nie znaleziono notatki.</Text>
            )}
          </View>
        </Screen>
      </NoteCloseTransition>
    );
  }

  return (
    <NoteCloseTransition>
      <Screen collapsable={false} edgeToEdgeBottom opaque>
        <NoteScreenHeader
          light={!contentReady}
          title={displayTitle}
          isPinned={displayNote.is_pinned === 1}
          tagCount={countTags(tagsInput)}
          searchActive={searchOpen}
          searchQuery={searchQuery}
          titleHighlight={titleHighlight}
          saveState={saveState}
          onChangeTitle={handleTitleChange}
          onPressTitle={handleSearchClose}
          onSearch={() => {
            Keyboard.dismiss();
            setSearchOpen((open) => !open);
          }}
          onPin={handleTogglePin}
          onMore={() => setMoreOpen(true)}
        />

        {contentReady ? (
          <>
            <NoteSearchBar
              visible={searchOpen}
              query={searchQuery}
              matchIndex={searchMatchIndex}
              matchTotal={searchMatchTotal}
              onChangeQuery={setSearchQuery}
              onPrev={handleSearchPrev}
              onNext={handleSearchNext}
              onClose={handleSearchClose}
            />

            <View style={styles.editorHost}>
              <NoteEditor
                noteId={displayNote.id}
                initialContent={displayNote.content}
                title={displayTitle}
                tagsInput={tagsInput}
                searchActive={searchOpen}
                searchQuery={searchQuery}
                searchMatchIndex={searchMatchIndex}
                onSearchMatchCount={setSearchMatchTotal}
                onTitleHighlight={setTitleHighlight}
                onExitSearch={handleSearchClose}
                onChange={handleContentChange}
              />
            </View>
          </>
        ) : (
          <View style={styles.editorHost} />
        )}

        <TagsSheet
          visible={tagsOpen}
          value={tagsInput}
          onChangeText={setTagsInput}
          onClose={() => setTagsOpen(false)}
          suggestions={tagSuggestions}
        />

        <BottomSheet visible={moreOpen} onClose={() => setMoreOpen(false)} title={displayNote.title}>
          <SheetAction
            icon="label-outline"
            label="Tagi"
            hint={countTags(tagsInput) > 0 ? tagsInput : 'Brak tagów'}
            onPress={() => {
              setMoreOpen(false);
              setTagsOpen(true);
            }}
          />
          <SheetAction
            icon="picture-as-pdf"
            label="Eksportuj do PDF"
            hint="Udostępnij sformatowany dokument"
            onPress={() =>
              runExport(shareNoteAsPdf, 'Nie udało się wyeksportować notatki do PDF.')
            }
          />
          <SheetAction
            icon="ios-share"
            label="Udostępnij jako .md"
            hint="Plik Markdown do przeniesienia gdzie indziej"
            onPress={() =>
              runExport(shareNoteAsMarkdown, 'Nie udało się udostępnić notatki.')
            }
          />
          <SheetAction
            icon="content-copy"
            label="Kopiuj tekst"
            hint="Wklej notatkę w dowolnym miejscu"
            onPress={() =>
              runExport(copyNoteToClipboard, 'Nie udało się skopiować notatki.')
            }
          />
          <SheetAction
            icon="delete-outline"
            label="Usuń notatkę"
            tone="danger"
            onPress={handleDelete}
          />
        </BottomSheet>
      </Screen>
    </NoteCloseTransition>
  );
}
