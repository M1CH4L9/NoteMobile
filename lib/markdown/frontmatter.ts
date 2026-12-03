const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function parseTagsValue(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((tag) => tag.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean);
  }

  return trimmed
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function splitFrontmatter(content: string) {
  const match = content.match(FRONTMATTER);
  if (!match) {
    return { frontmatter: {} as Record<string, string>, body: content };
  }

  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (key) frontmatter[key] = value;
  }

  return { frontmatter, body: match[2] };
}

/** For callers that have already split the content — see `NoteListItem`. */
export function tagsFromFrontmatter(frontmatter: Record<string, string>) {
  if (!frontmatter.tags) return [];
  return parseTagsValue(frontmatter.tags);
}

export function extractTags(content: string) {
  return tagsFromFrontmatter(splitFrontmatter(content).frontmatter);
}

export function setTagsInContent(content: string, tags: string[]) {
  const normalized = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
  const { frontmatter, body } = splitFrontmatter(content);

  if (normalized.length === 0) {
    delete frontmatter.tags;
  } else {
    frontmatter.tags = normalized.join(', ');
  }

  const lines = Object.entries(frontmatter).map(([key, value]) => `${key}: ${value}`);
  if (lines.length === 0) {
    return body;
  }

  return `---\n${lines.join('\n')}\n---\n${body}`;
}

export function getAllTagsFromNotes(notes: { content: string }[]) {
  const tagSet = new Set<string>();
  for (const note of notes) {
    for (const tag of extractTags(note.content)) {
      tagSet.add(tag);
    }
  }

  return [...tagSet].sort((a, b) => a.localeCompare(b, 'pl'));
}
