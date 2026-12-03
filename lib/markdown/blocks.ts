import { extractTags, setTagsInContent, splitFrontmatter } from '@/lib/markdown/frontmatter';
import { mergeParsedTasks, type TaskItem } from '@/lib/markdown/tasks';

const TASK_LINE = /^(\s*[-*]\s+)\[([ xX])\](\s*)(.*)$/;
const CHECKLIST_HEADING = /^##\s+(.+)$/;

export type ProseBlock = {
  type: 'prose';
  id: string;
  text: string;
};

export type ChecklistBlock = {
  type: 'checklist';
  id: string;
  title: string;
  tasks: TaskItem[];
};

export type ContentBlock = ProseBlock | ChecklistBlock;

/**
 * Block ids are session-local — they are React keys and ref-map keys, never
 * persisted, and every parse mints a fresh set. A counter is all that is needed,
 * and unlike `Crypto.randomUUID()` it is not a synchronous native call paid once
 * per block *and* per task on every parse, which is work that lands squarely
 * between tapping a note and the screen starting to move.
 */
let blockIdSeq = 0;

function createBlockId() {
  blockIdSeq += 1;
  return `b${blockIdSeq}`;
}

function stripLeadingTitle(body: string) {
  const lines = body.split('\n');
  let index = 0;

  while (index < lines.length && !lines[index].trim()) {
    index += 1;
  }

  if (index < lines.length && /^#\s+/.test(lines[index].trim())) {
    lines.splice(index, 1);
    while (index < lines.length && !lines[index].trim()) {
      lines.splice(index, 1);
    }
  }

  return lines.join('\n');
}

function parseTasksFromLines(lines: string[]): TaskItem[] {
  return lines.flatMap((line) => {
    const match = line.match(TASK_LINE);
    if (!match) return [];

    return [
      {
        id: createBlockId(),
        checked: match[2].toLowerCase() === 'x',
        text: match[4],
      },
    ];
  });
}

function popChecklistHeading(proseBuffer: string[]): string {
  while (proseBuffer.length > 0 && !proseBuffer[proseBuffer.length - 1]?.trim()) {
    proseBuffer.pop();
  }

  if (proseBuffer.length === 0) {
    return 'Checklista';
  }

  const lastLine = proseBuffer[proseBuffer.length - 1]?.trim() ?? '';
  const match = lastLine.match(CHECKLIST_HEADING);
  if (!match?.[1]) {
    return 'Checklista';
  }

  proseBuffer.pop();
  return match[1].trim() || 'Checklista';
}

export function parseBlocksFromContent(content: string): ContentBlock[] {
  const { body } = splitFrontmatter(content);
  const lines = stripLeadingTitle(body).split('\n');
  const blocks: ContentBlock[] = [];
  let proseBuffer: string[] = [];
  let taskBuffer: string[] = [];
  let pendingChecklistTitle = 'Checklista';

  const flushProse = (allowEmpty = false) => {
    const text = proseBuffer.join('\n').replace(/\n+$/, '');
    if (text || (allowEmpty && proseBuffer.length > 0)) {
      blocks.push({ type: 'prose', id: createBlockId(), text });
    } else if (allowEmpty && blocks.length === 0) {
      blocks.push({ type: 'prose', id: createBlockId(), text: '' });
    }
    proseBuffer = [];
  };

  const flushTasks = () => {
    if (taskBuffer.length === 0) return;
    blocks.push({
      type: 'checklist',
      id: createBlockId(),
      title: pendingChecklistTitle,
      tasks: parseTasksFromLines(taskBuffer),
    });
    taskBuffer = [];
    pendingChecklistTitle = 'Checklista';
  };

  for (const line of lines) {
    if (TASK_LINE.test(line)) {
      if (taskBuffer.length === 0) {
        pendingChecklistTitle = popChecklistHeading(proseBuffer);
        flushProse();
      }
      taskBuffer.push(line);
    } else {
      flushTasks();
      proseBuffer.push(line);
    }
  }

  flushTasks();
  flushProse(blocks.length === 0);

  if (blocks.length === 0) {
    blocks.push({ type: 'prose', id: createBlockId(), text: '' });
  }

  return normalizeEditorBlocks(blocks);
}

export function normalizeEditorBlocks(blocks: ContentBlock[]): ContentBlock[] {
  if (blocks.length === 0) {
    return [{ type: 'prose', id: createBlockId(), text: '' }];
  }

  const last = blocks[blocks.length - 1];
  if (last.type === 'checklist') {
    return [...blocks, { type: 'prose', id: createBlockId(), text: '' }];
  }

  return blocks;
}

export function mergeParsedBlocks(
  previous: ContentBlock[],
  parsed: ContentBlock[],
): ContentBlock[] {
  return parsed.map((block, index) => {
    const old = previous[index];
    if (!old || old.type !== block.type) {
      return block;
    }

    if (block.type === 'prose' && old.type === 'prose') {
      return { ...block, id: old.id };
    }

    if (block.type === 'checklist' && old.type === 'checklist') {
      return {
        ...block,
        id: old.id,
        title: block.title || old.title,
        tasks: mergeParsedTasks(old.tasks, block.tasks),
      };
    }

    return block;
  });
}

export function composeBlocksToBody(blocks: ContentBlock[], tags: string[]) {
  const parts = blocks
    .map((block) => {
      if (block.type === 'prose') {
        return block.text.trim();
      }

      const title = block.title.trim() || 'Checklista';
      const tasks = block.tasks
        .map((task) => `- [${task.checked ? 'x' : ' '}] ${task.text}`)
        .join('\n')
        .trim();

      return tasks ? `## ${title}\n${tasks}` : '';
    })
    .filter(Boolean);

  return setTagsInContent(parts.join('\n\n'), tags);
}

export function blocksSignature(blocks: ContentBlock[], tags: string[]) {
  const body = blocks
    .map((block) => {
      if (block.type === 'prose') {
        return `P:${block.text}`;
      }

      const tasks = block.tasks.map(
        (task) => `${task.checked ? '1' : '0'}:${task.text}`,
      );
      return `C:${block.title}|${tasks.join('|')}`;
    })
    .join('\n---\n');

  return `${body}\n---\n${tags.join(',')}`;
}

/**
 * Inserts a checklist where the caret is.
 *
 * A whole paragraph lives in one prose block, so appending after the block put
 * the checklist at the end of the paragraph no matter where you were typing.
 * When `cursor` is given the active block is split at the caret instead, and the
 * checklist lands between the two halves. The leading half keeps the original
 * block id so the text input it belongs to is not remounted.
 */
export function insertChecklistBlock(
  blocks: ContentBlock[],
  activeProseId: string | null,
  cursor?: number,
): { blocks: ContentBlock[]; checklistId: string } {
  const checklist: ChecklistBlock = {
    type: 'checklist',
    id: createBlockId(),
    title: 'Checklista',
    tasks: [{ id: createBlockId(), checked: false, text: '' }],
  };

  const activeIndex = activeProseId
    ? blocks.findIndex(
        (block) => block.type === 'prose' && block.id === activeProseId,
      )
    : -1;
  const activeBlock = activeIndex >= 0 ? blocks[activeIndex] : null;

  if (activeBlock?.type === 'prose' && typeof cursor === 'number') {
    const safeCursor = Math.max(0, Math.min(cursor, activeBlock.text.length));
    const before = activeBlock.text.slice(0, safeCursor).replace(/\s+$/, '');
    const after = activeBlock.text.slice(safeCursor).replace(/^\n+/, '');

    const replacement: ContentBlock[] = [
      { type: 'prose', id: activeBlock.id, text: before },
      checklist,
    ];
    if (after) {
      replacement.push({ type: 'prose', id: createBlockId(), text: after });
    }

    const next = [...blocks];
    next.splice(activeIndex, 1, ...replacement);

    return { blocks: normalizeEditorBlocks(next), checklistId: checklist.id };
  }

  let insertAt = blocks.length;
  if (activeIndex >= 0) {
    insertAt = activeIndex + 1;
  } else {
    const lastProseIndex = blocks.reduce(
      (result, block, index) => (block.type === 'prose' ? index : result),
      -1,
    );
    if (lastProseIndex >= 0) {
      insertAt = lastProseIndex + 1;
    }
  }

  const next = [...blocks];
  next.splice(insertAt, 0, checklist);

  return {
    blocks: normalizeEditorBlocks(next),
    checklistId: checklist.id,
  };
}

export function noteContentSignature(content: string) {
  const tags = extractTags(content);
  const blocks = parseBlocksFromContent(content);
  return blocksSignature(blocks, tags);
}
