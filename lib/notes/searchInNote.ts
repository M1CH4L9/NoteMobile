import type { ContentBlock } from '@/lib/markdown/blocks';

export type NoteSearchTarget =
  | { kind: 'title' }
  | { kind: 'prose'; blockId: string }
  | { kind: 'checklist-title'; blockId: string }
  | { kind: 'checklist-task'; blockId: string; taskId: string };

export type NoteSearchMatch = NoteSearchTarget & {
  start: number;
  end: number;
};

export function findMatchesInText(text: string, query: string) {
  const needle = query.trim();
  if (!needle) return [] as { start: number; end: number }[];

  const haystack = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const results: { start: number; end: number }[] = [];
  let position = 0;

  while (position < haystack.length) {
    const index = haystack.indexOf(lowerNeedle, position);
    if (index === -1) break;
    results.push({ start: index, end: index + needle.length });
    position = index + lowerNeedle.length;
  }

  return results;
}

export function buildNoteSearchMatches(
  title: string,
  blocks: ContentBlock[],
  query: string,
): NoteSearchMatch[] {
  const matches: NoteSearchMatch[] = [];

  for (const range of findMatchesInText(title, query)) {
    matches.push({ kind: 'title', ...range });
  }

  for (const block of blocks) {
    if (block.type === 'prose') {
      for (const range of findMatchesInText(block.text, query)) {
        matches.push({ kind: 'prose', blockId: block.id, ...range });
      }
      continue;
    }

    for (const range of findMatchesInText(block.title, query)) {
      matches.push({ kind: 'checklist-title', blockId: block.id, ...range });
    }

    for (const task of block.tasks) {
      for (const range of findMatchesInText(task.text, query)) {
        matches.push({
          kind: 'checklist-task',
          blockId: block.id,
          taskId: task.id,
          ...range,
        });
      }
    }
  }

  return matches;
}
