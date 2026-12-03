import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { noteToHtml } from '@/lib/markdown/toHtml';
import type { Note } from '@/types/note';

function sanitizeFilename(title: string) {
  const safe = title
    .trim()
    .replace(/[^\w\s-ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/gi, '')
    .replace(/\s+/g, '_');
  return safe || 'notatka';
}

export async function shareNoteAsPdf(note: Note) {
  const html = noteToHtml(note);
  const { uri } = await Print.printToFileAsync({ html });
  const filename = `${sanitizeFilename(note.title)}.pdf`;

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Udostępnianie nie jest dostępne na tym urządzeniu.');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: `Udostępnij PDF: ${note.title}`,
    UTI: 'com.adobe.pdf',
  });

  return filename;
}
