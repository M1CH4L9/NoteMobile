import {
  normalizeEditorBlocks,
  parseBlocksFromContent,
  type ContentBlock,
} from '@/lib/markdown/blocks';

type CacheEntry = {
  content: string;
  blocks: ContentBlock[];
};

/**
 * Session cache of parsed editor blocks, keyed by note id.
 *
 * Opening a note used to run `parseBlocksFromContent` inside the editor's
 * `useState` initializer — on the JS thread, in the middle of the stack slide.
 * Prefetching before `router.push` (or hitting a warm entry) keeps that cost
 * off the animation.
 */
const blockCache = new Map<string, CacheEntry>();

export function getCachedBlocks(id: string, content: string): ContentBlock[] | null {
  const entry = blockCache.get(id);
  if (!entry || entry.content !== content) return null;
  return entry.blocks;
}

export function rememberBlocks(
  id: string,
  content: string,
  blocks?: ContentBlock[],
): ContentBlock[] {
  const normalized =
    blocks ?? normalizeEditorBlocks(parseBlocksFromContent(content));
  blockCache.set(id, { content, blocks: normalized });
  return normalized;
}

/** Parse on miss; return cached blocks when content still matches. */
export function prefetchBlocks(id: string, content: string): ContentBlock[] {
  const hit = getCachedBlocks(id, content);
  if (hit) return hit;
  return rememberBlocks(id, content);
}

export function invalidateBlocks(id: string) {
  blockCache.delete(id);
}
