import * as Crypto from 'expo-crypto';

import { extractTitle } from '@/lib/markdown/parse';
import { setTitleInContent } from '@/lib/markdown/title';
import { invalidateBlocks } from '@/lib/markdown/blockCache';
import type { Note, NoteInput } from '@/types/note';

import { withDatabase } from './database';

export type SortMode = 'updated' | 'alpha';

export function sortNotesInMemory(notes: Note[], sort: SortMode = 'updated') {
  const copy = [...notes];

  if (sort === 'alpha') {
    return copy.sort((a, b) => {
      if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
      return a.title.localeCompare(b.title, 'pl', { sensitivity: 'base' });
    });
  }

  return copy.sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    return b.updated_at - a.updated_at;
  });
}

function orderClause(sort: SortMode) {
  if (sort === 'alpha') {
    return 'is_pinned DESC, title COLLATE NOCASE ASC';
  }

  return 'is_pinned DESC, updated_at DESC';
}

function mapRow(row: Record<string, unknown>): Note {
  const content = String(row.content);
  const storedTitle = String(row.title);
  return {
    id: String(row.id),
    title: storedTitle === '---' ? extractTitle(content, storedTitle) : storedTitle,
    content,
    created_at: Number(row.created_at),
    updated_at: Number(row.updated_at),
    is_pinned: Number(row.is_pinned),
  };
}

/**
 * Every note the app has read this session.
 *
 * Opening a note used to wait on a round trip to SQLite before it had anything
 * to render, so the editor screen mounted a spinner, then swapped in the real
 * tree mid-transition. The list has already read these rows, so the editor can
 * paint from here on its first frame and treat the database read as confirmation.
 */
const noteCache = new Map<string, Note>();

export function getCachedNote(id: string): Note | null {
  return noteCache.get(id) ?? null;
}

function remember<T extends Note>(note: T): T {
  noteCache.set(note.id, note);
  return note;
}

function rememberRows(rows: Record<string, unknown>[], sort: SortMode) {
  const notes = rows.map(mapRow);
  for (const note of notes) noteCache.set(note.id, note);
  if (sort === 'alpha' && notes.some((note, index) => note.title !== rows[index].title)) {
    return sortNotesInMemory(notes, sort);
  }
  return notes;
}

export async function getAllNotes(sort: SortMode = 'updated') {
  return withDatabase(async (db) => {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM notes ORDER BY ${orderClause(sort)}`,
    );
    return rememberRows(rows, sort);
  });
}

export async function getNoteById(id: string) {
  return withDatabase(async (db) => {
    const row = await db.getFirstAsync<Record<string, unknown>>(
      `SELECT * FROM notes WHERE id = ?`,
      [id],
    );
    return row ? remember(mapRow(row)) : null;
  });
}

export async function createNote(initialContent = '') {
  const now = Date.now();
  const content = initialContent || '# Nowa notatka\n\n';
  const note: Note = {
    id: Crypto.randomUUID(),
    title: extractTitle(content),
    content,
    created_at: now,
    updated_at: now,
    is_pinned: 0,
  };

  await withDatabase(async (db) => {
    await db.runAsync(
      `INSERT INTO notes (id, title, content, created_at, updated_at, is_pinned)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        note.id,
        note.title,
        note.content,
        note.created_at,
        note.updated_at,
        note.is_pinned,
      ],
    );
  });

  return remember(note);
}

export async function updateNote(id: string, input: NoteInput) {
  return withDatabase(async (db) => {
    const row = await db.getFirstAsync<Record<string, unknown>>(
      `SELECT * FROM notes WHERE id = ?`,
      [id],
    );

    if (!row) {
      throw new Error(`Note not found: ${id}`);
    }

    const existing = mapRow(row);
    const content = input.content ?? existing.content;
    const title = input.title ?? extractTitle(content, existing.title);
    const is_pinned = input.is_pinned ?? existing.is_pinned;
    const updated_at = Date.now();

    await db.runAsync(
      `UPDATE notes
       SET title = ?, content = ?, updated_at = ?, is_pinned = ?
       WHERE id = ?`,
      [title, content, updated_at, is_pinned, id],
    );

    return remember({
      ...existing,
      title,
      content,
      updated_at,
      is_pinned,
    });
  });
}

/**
 * Copies a note under a new id. `createNote` re-derives the title from the `# `
 * heading, so rewriting the heading is what keeps the `title` column in sync.
 * The copy is deliberately never pinned and gets fresh timestamps.
 */
export async function duplicateNote(id: string) {
  const existing = await getNoteById(id);
  if (!existing) return null;

  return createNote(setTitleInContent(existing.content, `${existing.title} (kopia)`));
}

export async function togglePinNote(id: string) {
  const existing = await getNoteById(id);
  if (!existing) return null;

  return updateNote(id, { is_pinned: existing.is_pinned ? 0 : 1 });
}

export async function deleteNote(id: string) {
  noteCache.delete(id);
  invalidateBlocks(id);
  return withDatabase(async (db) => {
    await db.runAsync(`DELETE FROM notes WHERE id = ?`, [id]);
  });
}

export async function restoreNote(note: Note) {
  remember(note);
  return withDatabase(async (db) => {
    await db.runAsync(
      `INSERT INTO notes (id, title, content, created_at, updated_at, is_pinned)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        note.id,
        note.title,
        note.content,
        note.created_at,
        note.updated_at,
        note.is_pinned,
      ],
    );
  });
}

export async function searchNotes(query: string, sort: SortMode = 'updated') {
  return withDatabase(async (db) => {
    const pattern = `%${query.trim()}%`;
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM notes
       WHERE title LIKE ? OR content LIKE ?
       ORDER BY ${orderClause(sort)}`,
      [pattern, pattern],
    );
    return rememberRows(rows, sort);
  });
}
