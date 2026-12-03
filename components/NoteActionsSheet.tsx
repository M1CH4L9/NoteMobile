import { useRef } from 'react';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { SheetAction } from '@/components/ui/SheetAction';
import { formatRelativeDate } from '@/lib/markdown/parse';
import type { Note } from '@/types/note';

type NoteActionsSheetProps = {
  note: Note | null;
  onClose: () => void;
  onTogglePin: (note: Note) => void;
  onDuplicate: (note: Note) => void;
  onExportPdf: (note: Note) => void;
  onShareMarkdown: (note: Note) => void;
  onCopyText: (note: Note) => void;
  onDelete: (note: Note) => void;
};

/**
 * Long-press menu for a row in the notes list. Swipe already covers pin and
 * delete; the point of the menu is that export and duplicate no longer require
 * opening the note first. Mirrors the note screen's own overflow sheet so the
 * two menus stay recognisably the same thing.
 */
export function NoteActionsSheet({
  note,
  onClose,
  onTogglePin,
  onDuplicate,
  onExportPdf,
  onShareMarkdown,
  onCopyText,
  onDelete,
}: NoteActionsSheetProps) {
  // `BottomSheet` stays mounted through its exit animation, so keep rendering the
  // last note's labels — reading `note` directly would blank them mid-slide.
  const snapshot = useRef<Note | null>(null);
  if (note) snapshot.current = note;
  const shown = note ?? snapshot.current;

  const isPinned = shown?.is_pinned === 1;

  const run = (action: (note: Note) => void) => () => {
    if (!shown) return;
    onClose();
    action(shown);
  };

  return (
    <BottomSheet
      visible={note !== null}
      onClose={onClose}
      title={shown?.title ?? ''}
      subtitle={shown ? `Zmieniono ${formatRelativeDate(shown.updated_at)}` : undefined}>
      <SheetAction
        icon="push-pin"
        label={isPinned ? 'Odepnij notatkę' : 'Przypnij notatkę'}
        hint={isPinned ? 'Wróci do pozostałych' : 'Trafi na górę listy'}
        onPress={run(onTogglePin)}
      />
      <SheetAction
        icon="file-copy"
        label="Duplikuj notatkę"
        hint="Tworzy kopię — przydatne przy szablonach"
        onPress={run(onDuplicate)}
      />
      <SheetAction
        icon="picture-as-pdf"
        label="Eksportuj do PDF"
        hint="Udostępnij sformatowany dokument"
        onPress={run(onExportPdf)}
      />
      <SheetAction
        icon="ios-share"
        label="Udostępnij jako .md"
        hint="Plik Markdown do przeniesienia gdzie indziej"
        onPress={run(onShareMarkdown)}
      />
      <SheetAction
        icon="content-copy"
        label="Kopiuj tekst"
        hint="Wklej notatkę w dowolnym miejscu"
        onPress={run(onCopyText)}
      />
      <SheetAction
        icon="delete-outline"
        label="Usuń notatkę"
        tone="danger"
        onPress={run(onDelete)}
      />
    </BottomSheet>
  );
}
