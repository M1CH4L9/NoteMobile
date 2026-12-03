import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  InteractionManager,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextInputSelectionChangeEventData,
} from 'react-native';
import {
  KeyboardStickyView,
  useFocusedInputHandler,
  useGenericKeyboardHandler,
  useReanimatedFocusedInput,
} from 'react-native-keyboard-controller';
import { runOnJS } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChecklistEditor, type ChecklistSearchHighlight } from '@/components/ChecklistEditor';
import { EditorToolbar, type FormatAction } from '@/components/EditorToolbar';
import { HighlightedText } from '@/components/HighlightedText';
import { useTheme } from '@/lib/theme/ThemeContext';
import { scrollBlockIntoView } from '@/lib/editor/scrollIntoView';
import {
  toggleBulletLine,
  toggleHeadingLine,
  wrapSelection,
} from '@/lib/markdown/format';
import {
  blocksSignature,
  composeBlocksToBody,
  insertChecklistBlock,
  mergeParsedBlocks,
  normalizeEditorBlocks,
  noteContentSignature,
  parseBlocksFromContent,
  type ChecklistBlock,
  type ContentBlock,
  type ProseBlock,
} from '@/lib/markdown/blocks';
import { getCachedBlocks, rememberBlocks } from '@/lib/markdown/blockCache';
import { extractTags } from '@/lib/markdown/frontmatter';
import { setTitleInContent } from '@/lib/markdown/title';
import {
  addEmptyTask,
  removeTask,
  splitTaskText,
  toggleTaskInList,
  updateTaskText,
} from '@/lib/markdown/tasks';
import {
  buildNoteSearchMatches,
  type NoteSearchMatch,
} from '@/lib/notes/searchInNote';

type NoteEditorProps = {
  noteId?: string;
  initialContent: string;
  title: string;
  tagsInput: string;
  searchActive?: boolean;
  searchQuery?: string;
  searchMatchIndex?: number;
  onSearchMatchCount?: (count: number) => void;
  onTitleHighlight?: (range: { start: number; end: number } | null) => void;
  onExitSearch?: () => void;
  onChange: (content: string) => void;
};

type Selection = { start: number; end: number };

/** Space below the sticky toolbar so the last line isn't flush against it. */
const TOOLBAR_CLEARANCE = 12;
const CONTENT_BOTTOM_PADDING = 16;
/** Starting guess only — the real height is measured on layout. */
const APPROX_TOOLBAR_HEIGHT = 58;

export function NoteEditor({
  noteId,
  initialContent,
  title,
  tagsInput,
  searchActive = false,
  searchQuery = '',
  searchMatchIndex = 0,
  onSearchMatchCount,
  onTitleHighlight,
  onExitSearch,
  onChange,
}: NoteEditorProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [blocks, setBlocks] = useState<ContentBlock[]>(() => {
    if (noteId) {
      const cached = getCachedBlocks(noteId, initialContent);
      if (cached) return cached;
    }
    const parsed = normalizeEditorBlocks(parseBlocksFromContent(initialContent));
    if (noteId) rememberBlocks(noteId, initialContent, parsed);
    return parsed;
  });
  const [checklistSearchState, setChecklistSearchState] = useState<{
    blockId: string;
    highlight: ChecklistSearchHighlight;
  } | null>(null);
  const [proseSearchState, setProseSearchState] = useState<{
    blockId: string;
    start: number;
    end: number;
  } | null>(null);
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [scrollViewportHeight, setScrollViewportHeight] = useState(0);
  const [newChecklistId, setNewChecklistId] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  /** Measured, because the caret math works in screen coordinates. */
  const [toolbarHeight, setToolbarHeight] = useState(APPROX_TOOLBAR_HEIGHT);
  /**
   * The toolbar is ~18 native views and 7 Reanimated shared values, and the
   * keyboard cannot possibly be up on the first frame — so none of it is needed
   * until the screen has arrived. Holding it back keeps that cost out of the
   * push, and takes its `onLayout` measurement out of the slide as well, which
   * is one fewer full re-render of the editor mid-animation.
   */
  const [toolbarReady, setToolbarReady] = useState(false);

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setToolbarReady(true));
    return () => task.cancel();
  }, []);

  /**
   * Destination keyboard height, delivered when the animation *starts* rather
   * than when it ends. `keyboardDidShow`/`DidHide` (and `useKeyboardState`) only
   * fire on completion, which left the content resizing a beat after the
   * keyboard had already finished sliding — the visible "teleport".
   */
  useGenericKeyboardHandler(
    {
      onStart: (event) => {
        'worklet';
        runOnJS(setKeyboardHeight)(event.height);
      },
    },
    [],
  );

  const selectionRef = useRef<Selection>(selection);
  const proseInputRefs = useRef<Record<string, TextInput | null>>({});
  const pendingFocusBlockRef = useRef<string | null>(null);
  const pendingChecklistEditRef = useRef<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const blockRefs = useRef<Record<string, View | null>>({});
  const scrollYRef = useRef(0);
  const blocksHeightRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocalEdit = useRef(false);
  /**
   * The content as the editor last saw it, so an external update can be told
   * apart from an echo of our own save.
   *
   * Derived from `blocks` rather than re-parsing `initialContent`: that is the
   * same parse run twice, and because a `useRef` argument is evaluated eagerly
   * it was re-parsing the whole note on *every* render — on mount, in front of
   * the push animation, and again on each keystroke. `parseBlocksFromContent`
   * already normalises, and `normalizeEditorBlocks` is idempotent, so `blocks`
   * is exactly the array `noteContentSignature` was building for itself.
   */
  const lastSignature = useRef<string | null>(null);
  if (lastSignature.current === null) {
    lastSignature.current = blocksSignature(blocks, extractTags(initialContent));
  }
  const activeProseBlockId = useRef<string | null>(null);
  const lastTagsInput = useRef(tagsInput);
  /** Screen-space bounds of the scroll viewport, for the caret math. */
  const scrollTopRef = useRef(0);
  const scrollBottomRef = useRef(0);
  const lastCaretRef = useRef<{ top: number; bottom: number } | null>(null);
  const caretLineRef = useRef(28);
  const showToolbarRef = useRef(true);
  const containerRef = useRef<View>(null);
  const scrollViewportHeightRef = useRef(0);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { input: focusedInput } = useReanimatedFocusedInput();

  selectionRef.current = selection;

  /** Latest caret position, kept so it can be re-checked when the keyboard moves. */
  const rememberCaret = useCallback((top: number, bottom: number) => {
    lastCaretRef.current = { top, bottom };
    ensureCaretVisibleRef.current?.(top, bottom);
  }, []);
  const ensureCaretVisibleRef = useRef<((top: number, bottom: number) => void) | null>(null);

  /**
   * Re-measure the viewport in window coordinates; `onLayout` only gives local
   * ones, and the caret arrives in screen space. Measured off the container
   * because the ScrollView sits at its origin and `View` exposes the method.
   */
  const measureScrollViewport = useCallback(() => {
    containerRef.current?.measureInWindow((_x, y) => {
      scrollTopRef.current = y;
      scrollBottomRef.current = y + scrollViewportHeightRef.current;
    });
  }, []);

  /**
   * Extra scrollable room to reserve under the content while the keyboard is up.
   *
   * `KeyboardStickyView` translates the toolbar up by exactly `keyboardHeight`,
   * and the toolbar is a flex sibling *below* this scroll view — transforms do
   * not affect layout. So the toolbar's own height cancels out: the strip of the
   * scroll view hidden by (toolbar + keyboard) is always exactly `keyboardHeight`,
   * whether the toolbar is shown (editing) or unmounted (search).
   *
   * This relies on the window NOT shrinking when the keyboard opens — the same
   * invariant `KeyboardStickyView` already depends on. On Android that is
   * guaranteed by `KeyboardProvider` (edge-to-edge; it insets the content by
   * systemBars only, never by ime); on iOS the window never resizes. See the
   * `__DEV__` assertion below.
   */
  const bottomPadding = keyboardHeight > 0 ? keyboardHeight + TOOLBAR_CLEARANCE : 0;

  const searchMatches = useMemo(
    () => buildNoteSearchMatches(title, blocks, searchQuery),
    [title, blocks, searchQuery],
  );

  // Both of these read the viewport from the ref rather than the state. They only
  // ever run from event handlers and effects, so the ref is always current — and
  // the state deliberately lags behind it now (see the ScrollView's `onLayout`).
  const clampIfPastContent = useCallback(() => {
    const viewport = scrollViewportHeightRef.current;
    if (searchActive || viewport <= 0) return;

    // `blocksHeightRef` is the panel's border-box height, so it already contains
    // CONTENT_BOTTOM_PADDING — adding it again here made the clamp overshoot and
    // nudged the content on every keyboard dismissal.
    const maxY = Math.max(0, blocksHeightRef.current + bottomPadding - viewport);

    if (scrollYRef.current > maxY + 4) {
      // Unanimated: this fires while the keyboard is closing, and an animated
      // correction arriving after it drifts the content under your eyes.
      scrollRef.current?.scrollTo({ y: maxY, animated: false });
      scrollYRef.current = maxY;
    }
  }, [bottomPadding, searchActive]);

  const scrollToBlock = useCallback(
    (blockId: string, animated = true) => {
      const viewport = scrollViewportHeightRef.current;
      if (viewport <= 0) return;
      const block = blockRefs.current[blockId];
      if (!block) return;

      scrollBlockIntoView(scrollRef, contentRef, block, scrollYRef, {
        viewportHeight: viewport,
        // Everything below this much of the viewport is covered by the keyboard,
        // or by the toolbar riding on top of it — see `bottomPadding` for why the
        // toolbar contributes nothing extra. Identical in search mode, where the
        // toolbar is unmounted and the keyboard covers the same strip directly.
        keyboardHeight,
        marginTop: 72,
        marginBottom: TOOLBAR_CLEARANCE,
      });

      if (!animated) {
        scrollRef.current?.scrollTo({ y: scrollYRef.current, animated: false });
      }
    },
    [keyboardHeight],
  );

  const editorLineHeight = theme.typography.editor.lineHeight ?? 27;

  /**
   * Keeps the caret clear of the keyboard, in screen coordinates.
   *
   * Everything here is relative — how far the caret is past the safe area, and
   * scroll by exactly that — so it needs no `measureLayout` and works for the
   * checklist inputs as well as the prose ones. Scrolling is unanimated on
   * purpose: an animated `scrollTo` runs ~300ms and reads as lag while typing.
   */
  const ensureCaretVisible = useCallback(
    (caretTop: number, caretBottom: number) => {
      const scrollView = scrollRef.current;
      if (!scrollView || searchActive) return;

      const obstructedFrom =
        keyboardHeight > 0
          ? windowHeight - keyboardHeight - (showToolbarRef.current ? toolbarHeight : 0)
          : scrollBottomRef.current;

      const safeBottom = Math.min(scrollBottomRef.current, obstructedFrom) - TOOLBAR_CLEARANCE;
      const safeTop = scrollTopRef.current + TOOLBAR_CLEARANCE;

      let delta = 0;
      if (caretBottom > safeBottom) {
        delta = caretBottom - safeBottom;
      } else if (caretTop < safeTop) {
        delta = caretTop - safeTop;
      } else {
        return;
      }

      if (Math.abs(delta) < 4) return;

      const nextY = Math.max(0, scrollYRef.current + delta);
      scrollYRef.current = nextY;
      scrollView.scrollTo({ y: nextY, animated: false });
    },
    [keyboardHeight, searchActive, toolbarHeight, windowHeight],
  );

  /**
   * Caret position straight from the platform — accurate through soft-wrapping,
   * which a character offset alone cannot tell you.
   */
  useFocusedInputHandler(
    {
      onSelectionChange: (event) => {
        'worklet';
        const focused = focusedInput.value;
        // Focus moves before the new input's layout is published, so without
        // this the first event after switching inputs (Enter in a checklist,
        // say) positions the new caret against the old input's box.
        if (!focused || focused.target !== event.target) return;

        const top = focused.layout.absoluteY + event.selection.end.y;
        runOnJS(rememberCaret)(top, top + caretLineRef.current);
      },
    },
    [],
  );

  ensureCaretVisibleRef.current = ensureCaretVisible;
  caretLineRef.current = editorLineHeight;
  // Mirrors `showToolbar` below — the caret math must not reserve room for a
  // toolbar that has not mounted yet.
  showToolbarRef.current = toolbarReady && !searchActive;

  // The keyboard height only lands once it starts animating, by which point the
  // caret has long since been reported. Re-check against the new safe area, and
  // re-measure because the toolbar's safe-area padding changes with it.
  useEffect(() => {
    if (keyboardHeight <= 0) return;
    const timer = setTimeout(() => {
      measureScrollViewport();
      const caret = lastCaretRef.current;
      if (caret) ensureCaretVisible(caret.top, caret.bottom);
    }, 40);
    return () => clearTimeout(timer);
  }, [ensureCaretVisible, keyboardHeight, measureScrollViewport]);

  // Window size changes (rotation, split screen) invalidate the cached bounds.
  useEffect(() => {
    measureScrollViewport();
  }, [measureScrollViewport, windowHeight, windowWidth]);

  // The padding math (and KeyboardStickyView) both assume the window does not
  // shrink when the keyboard opens. Shout in dev if that ever stops holding —
  // silently compensating here would only desync us from the toolbar.
  const restViewportRef = useRef(0);
  useEffect(() => {
    if (!__DEV__ || scrollViewportHeight <= 0) return;
    if (keyboardHeight <= 0) {
      restViewportRef.current = scrollViewportHeight;
      return;
    }
    // Threshold, not zero: on iOS the viewport legitimately *grows* ~30px when
    // the keyboard opens, because the toolbar wrapper drops its safe-area padding.
    const shrink = restViewportRef.current - scrollViewportHeight;
    if (shrink > 24) {
      console.warn(
        `[NoteEditor] Viewport shrank ${shrink}px on keyboard open — the window is ` +
          'resizing. bottomPadding and KeyboardStickyView are both wrong now.',
      );
    }
  }, [keyboardHeight, scrollViewportHeight]);

  useLayoutEffect(() => {
    if (!searchActive || !proseSearchState || scrollViewportHeight <= 0) return;

    const run = () => scrollToBlock(proseSearchState.blockId);
    const timers = [120, 300, 550].map((delay) => setTimeout(run, delay));
    return () => timers.forEach(clearTimeout);
  }, [
    proseSearchState,
    scrollToBlock,
    scrollViewportHeight,
    searchActive,
    searchMatchIndex,
  ]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );

  const applySearchMatch = useCallback(
    (match: NoteSearchMatch) => {
      if (match.kind === 'title') {
        onTitleHighlight?.({ start: match.start, end: match.end });
        setChecklistSearchState(null);
        setProseSearchState(null);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }

      onTitleHighlight?.(null);

      if (match.kind === 'prose') {
        setChecklistSearchState(null);
        setProseSearchState({
          blockId: match.blockId,
          start: match.start,
          end: match.end,
        });
        return;
      }

      setProseSearchState(null);

      if (match.kind === 'checklist-title') {
        setChecklistSearchState({
          blockId: match.blockId,
          highlight: {
            field: 'title',
            start: match.start,
            end: match.end,
          },
        });
        return;
      }

      setChecklistSearchState({
        blockId: match.blockId,
        highlight: {
          field: 'task',
          taskId: match.taskId,
          start: match.start,
          end: match.end,
        },
      });
    },
    [onTitleHighlight],
  );

  useEffect(() => {
    onSearchMatchCount?.(searchMatches.length);
  }, [onSearchMatchCount, searchMatches.length]);

  useEffect(() => {
    if (!searchActive || !searchQuery.trim()) {
      onTitleHighlight?.(null);
      setChecklistSearchState(null);
      setProseSearchState(null);
      return;
    }

    if (searchMatches.length === 0) {
      onTitleHighlight?.(null);
      setChecklistSearchState(null);
      setProseSearchState(null);
      return;
    }

    const safeIndex =
      ((searchMatchIndex % searchMatches.length) + searchMatches.length) %
      searchMatches.length;
    applySearchMatch(searchMatches[safeIndex]);
  }, [
    applySearchMatch,
    onTitleHighlight,
    searchActive,
    searchMatchIndex,
    searchMatches,
    searchQuery,
  ]);

  useEffect(() => {
    if (!newChecklistId) return;
    const timer = setTimeout(() => setNewChecklistId(null), 600);
    return () => clearTimeout(timer);
  }, [newChecklistId]);

  const contentSyncPrimed = useRef(false);

  useEffect(() => {
    if (isLocalEdit.current) {
      isLocalEdit.current = false;
      return;
    }

    // `lastSignature` was just computed from this exact string during the first
    // render, so the mount pass can only ever conclude "unchanged" — at the cost
    // of a second full parse of the note, right as the push starts.
    if (!contentSyncPrimed.current) {
      contentSyncPrimed.current = true;
      return;
    }

    const signature = noteContentSignature(initialContent);
    if (signature === lastSignature.current) {
      return;
    }

    lastSignature.current = signature;
    setBlocks((previous) => {
      const next = normalizeEditorBlocks(
        mergeParsedBlocks(previous, parseBlocksFromContent(initialContent)),
      );
      if (noteId) rememberBlocks(noteId, initialContent, next);
      return next;
    });
  }, [initialContent, noteId]);

  const emitChange = useCallback(
    (nextBlocks: ContentBlock[], tagString: string) => {
      const tags = tagString
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      const body = composeBlocksToBody(nextBlocks, tags);
      const withTitle = setTitleInContent(body, title.trim() || 'Bez tytułu');
      lastSignature.current = noteContentSignature(withTitle);
      if (noteId) rememberBlocks(noteId, withTitle, nextBlocks);
      onChange(withTitle);
    },
    [noteId, onChange, title],
  );

  const scheduleSave = useCallback(
    (nextBlocks: ContentBlock[], tagString = tagsInput) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        emitChange(nextBlocks, tagString);
      }, 320);
    },
    [emitChange, tagsInput],
  );

  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  useEffect(() => {
    if (lastTagsInput.current === tagsInput) return;
    lastTagsInput.current = tagsInput;
    isLocalEdit.current = true;
    emitChange(blocksRef.current, tagsInput);
  }, [tagsInput, emitChange]);

  const updateBlocks = useCallback(
    (nextBlocks: ContentBlock[]) => {
      isLocalEdit.current = true;
      const normalized = normalizeEditorBlocks(nextBlocks);
      setBlocks(normalized);
      scheduleSave(normalized);
    },
    [scheduleSave],
  );

  const getActiveProseBlock = useCallback((): ProseBlock | null => {
    const blockId = activeProseBlockId.current;
    if (!blockId) return null;
    const block = blocks.find(
      (item): item is ProseBlock => item.type === 'prose' && item.id === blockId,
    );
    return block ?? null;
  }, [blocks]);

  const updateProseBlock = useCallback(
    (blockId: string, text: string, nextSelection?: Selection) => {
      isLocalEdit.current = true;
      const nextBlocks = blocks.map((block) =>
        block.type === 'prose' && block.id === blockId ? { ...block, text } : block,
      );
      const normalized = normalizeEditorBlocks(nextBlocks);
      setBlocks(normalized);
      if (nextSelection) {
        setSelection(nextSelection);
        selectionRef.current = nextSelection;
        requestAnimationFrame(() => {
          proseInputRefs.current[blockId]?.setNativeProps({ selection: nextSelection });
        });
      }
      scheduleSave(normalized);
    },
    [blocks, scheduleSave],
  );

  const updateChecklistBlock = useCallback(
    (
      blockId: string,
      patch: Partial<Pick<ChecklistBlock, 'tasks' | 'title'>>,
    ) => {
      isLocalEdit.current = true;
      const nextBlocks = blocks.map((block) => {
        if (block.type !== 'checklist' || block.id !== blockId) {
          return block;
        }
        return { ...block, ...patch };
      });
      const normalized = normalizeEditorBlocks(nextBlocks);
      setBlocks(normalized);
      scheduleSave(normalized);
    },
    [blocks, scheduleSave],
  );

  const removeChecklistBlock = useCallback(
    (blockId: string) => {
      setNewChecklistId(null);
      updateBlocks(blocks.filter((block) => block.id !== blockId));
    },
    [blocks, updateBlocks],
  );

  const handleAddChecklist = useCallback(() => {
    const { blocks: nextBlocks, checklistId } = insertChecklistBlock(
      blocks,
      activeProseBlockId.current,
      selectionRef.current.start,
    );
    updateBlocks(nextBlocks);
    setNewChecklistId(checklistId);
  }, [blocks, updateBlocks]);

  const handleFormat = useCallback(
    (action: FormatAction) => {
      const proseBlock = getActiveProseBlock();
      if (!proseBlock) return;

      const currentSelection = selectionRef.current;
      let result: { text: string; selection: Selection };
      switch (action) {
        case 'bold':
          result = wrapSelection(proseBlock.text, currentSelection, '**');
          break;
        case 'italic':
          result = wrapSelection(proseBlock.text, currentSelection, '*');
          break;
        // Markdown has no underline. `__` would be ambiguous (it means bold in
        // CommonMark), so use the HTML tag — it survives .md export intact.
        case 'underline':
          result = wrapSelection(proseBlock.text, currentSelection, '<u>', '</u>');
          break;
        case 'strikethrough':
          result = wrapSelection(proseBlock.text, currentSelection, '~~');
          break;
        case 'heading':
          result = toggleHeadingLine(proseBlock.text, currentSelection);
          break;
        case 'bullet':
          result = toggleBulletLine(proseBlock.text, currentSelection);
          break;
        default:
          return;
      }

      updateProseBlock(proseBlock.id, result.text, result.selection);
    },
    [getActiveProseBlock, updateProseBlock],
  );

  const focusProseBlock = useCallback((blockId: string) => {
    activeProseBlockId.current = blockId;
    setTimeout(() => proseInputRefs.current[blockId]?.focus(), 60);
  }, []);

  const requestEditProse = useCallback(
    (blockId: string) => {
      if (!searchActive) {
        focusProseBlock(blockId);
        return;
      }
      pendingFocusBlockRef.current = blockId;
      onExitSearch?.();
    },
    [focusProseBlock, onExitSearch, searchActive],
  );

  /** Tapping the blank space under the text should start writing, not do nothing. */
  const focusLastProseBlock = useCallback(() => {
    if (searchActive) return;

    for (let index = blocks.length - 1; index >= 0; index -= 1) {
      const block = blocks[index];
      if (block.type === 'prose') {
        focusProseBlock(block.id);
        return;
      }
    }
  }, [blocks, focusProseBlock, searchActive]);

  const requestEditChecklist = useCallback(
    (blockId: string) => {
      if (!searchActive) return;
      pendingChecklistEditRef.current = blockId;
      onExitSearch?.();
    },
    [onExitSearch, searchActive],
  );

  useEffect(() => {
    if (searchActive) return;

    if (pendingFocusBlockRef.current) {
      const blockId = pendingFocusBlockRef.current;
      pendingFocusBlockRef.current = null;
      focusProseBlock(blockId);
    }

    if (pendingChecklistEditRef.current) {
      setNewChecklistId(pendingChecklistEditRef.current);
      pendingChecklistEditRef.current = null;
    }
  }, [focusProseBlock, searchActive]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: 'transparent',
        },
        editorScroll: {
          flex: 1,
        },
        editorContent: {
          flexGrow: 1,
        },
        // One screenful is the floor, so a fresh note reads as a page to write
        // on rather than a second title field. Beyond that it tracks content.
        textPanel: {
          flexGrow: 1,
          borderRadius: theme.radii.lg,
          paddingHorizontal: theme.spacing.md,
          paddingTop: theme.spacing.sm,
          paddingBottom: CONTENT_BOTTOM_PADDING,
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.border,
        },
        // Soaks up leftover space on a short note and collapses to nothing on
        // a long one — it must never add height of its own.
        fillTapArea: {
          flexGrow: 1,
        },
        input: {
          ...theme.typography.editor,
          color: theme.colors.textPrimary,
          minHeight: 28,
          padding: 0,
          marginVertical: theme.spacing.xs,
        },
        firstInput: {
          paddingTop: theme.spacing.xs,
          minHeight: 40,
        },
      }),
    [theme],
  );

  const showToolbar = toolbarReady && !searchActive;

  return (
    <View ref={containerRef} collapsable={false} style={styles.container}>
      <ScrollView
        ref={scrollRef}
        style={styles.editorScroll}
        contentContainerStyle={[styles.editorContent, { paddingBottom: bottomPadding }]}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        onScrollEndDrag={clampIfPastContent}
        onMomentumScrollEnd={clampIfPastContent}
        // The keyboard closing shrinks `bottomPadding` by a whole keyboard height
        // and can strand the offset way past the new maximum. This is the only
        // callback that fires once the content size has actually changed; it is
        // a no-op whenever the content grows.
        onContentSizeChange={clampIfPastContent}
        scrollEventThrottle={16}
        onLayout={(event: LayoutChangeEvent) => {
          const height = event.nativeEvent.layout.height;
          scrollViewportHeightRef.current = height;
          measureScrollViewport();

          // Everything that scrolls reads the ref above, which is already correct.
          // The state exists only to re-run the search effects, and committing it
          // here — the first layout lands mid-push — used to re-render the entire
          // editor while the card was still sliding. Nothing needs it that early.
          InteractionManager.runAfterInteractions(() => {
            setScrollViewportHeight((current) =>
              Math.abs(current - scrollViewportHeightRef.current) > 1
                ? scrollViewportHeightRef.current
                : current,
            );
          });
        }}>
        <View
          ref={contentRef}
          collapsable={false}
          style={styles.textPanel}
          onLayout={(event: LayoutChangeEvent) => {
            blocksHeightRef.current = event.nativeEvent.layout.height;
          }}>
          {blocks.map((block, index) => (
            <View
              key={block.id}
              ref={(node) => {
                blockRefs.current[block.id] = node;
              }}
              collapsable={false}>
              {block.type === 'prose' ? (
                searchActive ? (
                  <Pressable onPress={() => requestEditProse(block.id)}>
                    <HighlightedText
                      text={block.text}
                      searchQuery={searchQuery}
                      activeHighlight={
                        proseSearchState?.blockId === block.id
                          ? { start: proseSearchState.start, end: proseSearchState.end }
                          : undefined
                      }
                      style={[styles.input, index === 0 && styles.firstInput]}
                    />
                  </Pressable>
                ) : (
                  <TextInput
                    ref={(ref) => {
                      proseInputRefs.current[block.id] = ref;
                    }}
                    value={block.text}
                    onChangeText={(text) => updateProseBlock(block.id, text)}
                    onFocus={() => {
                      activeProseBlockId.current = block.id;
                    }}
                    onSelectionChange={(
                      event: NativeSyntheticEvent<TextInputSelectionChangeEventData>,
                    ) => {
                      activeProseBlockId.current = block.id;
                      const nextSelection = event.nativeEvent.selection;
                      setSelection(nextSelection);
                      selectionRef.current = nextSelection;
                    }}
                    multiline
                    placeholder={index === 0 ? 'Treść notatki...' : undefined}
                    placeholderTextColor={theme.colors.textSecondary}
                    style={[styles.input, index === 0 && styles.firstInput]}
                    textAlignVertical="top"
                    selectionColor={theme.colors.accentLight}
                    cursorColor={theme.colors.accent}
                    scrollEnabled={false}
                  />
                )
              ) : (
                <ChecklistEditor
                  title={block.title}
                  tasks={block.tasks}
                  noteTitle={title}
                  searchQuery={searchActive ? searchQuery : undefined}
                  searchHighlight={
                    checklistSearchState?.blockId === block.id
                      ? checklistSearchState.highlight
                      : null
                  }
                  scrollViewRef={scrollRef}
                  contentRef={contentRef}
                  scrollYRef={scrollYRef}
                  scrollViewportHeight={scrollViewportHeight}
                  keyboardHeight={keyboardHeight}
                  readOnly={searchActive}
                  onRequestEdit={() => requestEditChecklist(block.id)}
                  startInEditMode={newChecklistId === block.id}
                  onTitleChange={(nextTitle) =>
                    updateChecklistBlock(block.id, { title: nextTitle })
                  }
                  onReorder={(tasks) => updateChecklistBlock(block.id, { tasks })}
                  onToggle={(taskIndex) =>
                    updateChecklistBlock(block.id, {
                      tasks: toggleTaskInList(block.tasks, taskIndex),
                    })
                  }
                  onChangeText={(taskIndex, text) =>
                    updateChecklistBlock(block.id, {
                      tasks: updateTaskText(block.tasks, taskIndex, text),
                    })
                  }
                  onAdd={() => {
                    const { tasks, newTaskId } = addEmptyTask(block.tasks);
                    updateChecklistBlock(block.id, { tasks });
                    return newTaskId;
                  }}
                  onSplitTask={(taskIndex, text) => {
                    const result = splitTaskText(block.tasks, taskIndex, text);
                    if (!result) return null;
                    updateChecklistBlock(block.id, { tasks: result.tasks });
                    return result.newTaskId;
                  }}
                  onRemove={(taskIndex) =>
                    updateChecklistBlock(block.id, {
                      tasks: removeTask(block.tasks, taskIndex),
                    })
                  }
                  onRemoveSection={() => removeChecklistBlock(block.id)}
                />
              )}
            </View>
          ))}

          <Pressable
            style={styles.fillTapArea}
            onPress={focusLastProseBlock}
            accessibilityLabel="Pisz dalej"
          />
        </View>
      </ScrollView>

      {showToolbar ? (
        <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
          <View
            onLayout={(event: LayoutChangeEvent) => {
              const next = event.nativeEvent.layout.height;
              // Only commit real changes — this re-renders the editor.
              setToolbarHeight((current) => (Math.abs(current - next) > 1 ? next : current));
            }}
            style={{
              paddingBottom:
                keyboardHeight > 0 ? theme.spacing.xs : Math.max(insets.bottom, theme.spacing.xs),
            }}>
            <EditorToolbar onFormat={handleFormat} onAddChecklist={handleAddChecklist} />
          </View>
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}
