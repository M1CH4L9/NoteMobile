/**
 * Wraps the selection in markers, leaving the inner text selected so it can be
 * typed over. `close` defaults to `open` for the symmetric Markdown markers
 * (`**`, `*`, `~~`); underline passes `<u>` / `</u>` separately.
 */
export function wrapSelection(
  content: string,
  selection: { start: number; end: number },
  open: string,
  close: string = open,
) {
  const { start, end } = selection;
  const selected = content.slice(start, end) || 'tekst';
  const wrapped = `${open}${selected}${close}`;

  return {
    text: content.slice(0, start) + wrapped + content.slice(end),
    selection: {
      start: start + open.length,
      end: start + open.length + selected.length,
    },
  };
}

function lineBoundsAt(content: string, index: number) {
  const start = content.lastIndexOf('\n', index - 1) + 1;
  const lineEnd = content.indexOf('\n', index);
  return { start, end: lineEnd === -1 ? content.length : lineEnd };
}

/** Adds or removes a "- " bullet marker on the line holding the cursor. */
export function toggleBulletLine(content: string, selection: { start: number; end: number }) {
  const { start, end } = lineBoundsAt(content, selection.start);
  const line = content.slice(start, end);

  const nextLine = /^\s*[-*]\s+/.test(line)
    ? line.replace(/^(\s*)[-*]\s+/, '$1')
    : `- ${line}`;

  return {
    text: content.slice(0, start) + nextLine + content.slice(end),
    selection: { start: start + nextLine.length, end: start + nextLine.length },
  };
}

export function toggleHeadingLine(content: string, selection: { start: number; end: number }) {
  const lineStart = content.lastIndexOf('\n', selection.start - 1) + 1;
  const lineEnd = content.indexOf('\n', selection.start);
  const end = lineEnd === -1 ? content.length : lineEnd;
  const line = content.slice(lineStart, end);

  const nextLine = line.startsWith('# ')
    ? line.replace(/^#\s+/, '')
    : `# ${line.replace(/^#+\s+/, '')}`;

  return {
    text: content.slice(0, lineStart) + nextLine + content.slice(end),
    selection: { start: lineStart, end: lineStart + nextLine.length },
  };
}
