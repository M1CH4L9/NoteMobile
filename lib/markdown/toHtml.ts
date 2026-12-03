import { parseBlocksFromContent } from '@/lib/markdown/blocks';
import { extractTags } from '@/lib/markdown/frontmatter';

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMarkdown(text: string): string {
  let result = escapeHtml(text);
  // `**` must run before `*`, or bold gets eaten as two empty italics.
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/\*(.+?)\*/g, '<em>$1</em>');
  result = result.replace(/~~(.+?)~~/g, '<del>$1</del>');
  // The toolbar writes literal <u> tags, which `escapeHtml` has just neutered —
  // let those two back through, and nothing else.
  result = result.replace(/&lt;u&gt;(.+?)&lt;\/u&gt;/g, '<u>$1</u>');
  result = result.replace(/`(.+?)`/g, '<code>$1</code>');
  return result;
}

function proseToHtml(text: string): string {
  const lines = text.split('\n');
  const parts: string[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    parts.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
    paragraph = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const heading =
      trimmed.match(/^###\s+(.+)$/) ??
      trimmed.match(/^##\s+(.+)$/) ??
      trimmed.match(/^#\s+(.+)$/);

    if (heading) {
      flushParagraph();
      const level = trimmed.startsWith('###') ? 3 : trimmed.startsWith('##') ? 2 : 1;
      parts.push(`<h${level}>${inlineMarkdown(heading[1])}</h${level}>`);
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();
  return parts.join('\n');
}

export function noteToHtml(note: { title: string; content: string }) {
  const tags = extractTags(note.content);
  const blocks = parseBlocksFromContent(note.content);
  const bodyParts: string[] = [`<h1>${escapeHtml(note.title)}</h1>`];

  if (tags.length > 0) {
    bodyParts.push(
      `<p class="tags">${tags.map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`).join(' ')}</p>`,
    );
  }

  for (const block of blocks) {
    if (block.type === 'prose') {
      if (block.text.trim()) {
        bodyParts.push(proseToHtml(block.text));
      }
      continue;
    }

    bodyParts.push(`<h2>${escapeHtml(block.title)}</h2>`);
    bodyParts.push('<ul class="checklist">');
    for (const task of block.tasks) {
      const checked = task.checked ? ' checked' : '';
      bodyParts.push(
        `<li class="task${task.checked ? ' done' : ''}"><input type="checkbox"${checked} disabled> ${inlineMarkdown(task.text)}</li>`,
      );
    }
    bodyParts.push('</ul>');
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
  @page { margin: 20px; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    padding: 24px;
    color: #1a1a1a;
    line-height: 1.55;
  }
  h1 { font-size: 24px; margin: 0 0 8px; }
  h2 { font-size: 18px; margin: 20px 0 8px; color: #6D28D9; }
  h3 { font-size: 16px; margin: 16px 0 6px; }
  .tags { margin-bottom: 16px; }
  .tag {
    background: #EDE9FE;
    color: #6D28D9;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;
    margin-right: 4px;
  }
  .checklist { list-style: none; padding: 0; margin: 0; }
  .task { padding: 4px 0; }
  .task.done { color: #888; text-decoration: line-through; }
  p { margin: 8px 0; }
  u { text-decoration: underline; }
  del { text-decoration: line-through; color: #888; }
  code { background: #f3f4f6; padding: 1px 4px; border-radius: 4px; }
  </style>
</head>
<body>
${bodyParts.join('\n')}
</body>
</html>`;
}
