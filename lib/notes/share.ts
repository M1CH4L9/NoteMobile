import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import type { Note } from '@/types/note';

function sanitizeFilename(title: string) {
  const safe = title
    .trim()
    .replace(/[^\w\s-ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/gi, '')
    .replace(/\s+/g, '_');
  return safe || 'notatka';
}

export async function shareNoteAsMarkdown(note: Note) {
  const filename = `${sanitizeFilename(note.title)}.md`;
  const path = `${FileSystem.cacheDirectory}${filename}`;

  await FileSystem.writeAsStringAsync(path, note.content, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Udostępnianie nie jest dostępne na tym urządzeniu.');
  }

  await Sharing.shareAsync(path, {
    mimeType: 'text/markdown',
    dialogTitle: `Udostępnij: ${note.title}`,
    UTI: 'net.daringfireball.markdown',
  });
}

export async function copyNoteToClipboard(note: Note) {
  await Clipboard.setStringAsync(note.content);
}

export async function importMarkdownFile() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/markdown', 'text/plain', 'text/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const content = await FileSystem.readAsStringAsync(result.assets[0].uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return content.trim() ? content : null;
}
