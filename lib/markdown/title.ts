import { splitFrontmatter } from '@/lib/markdown/frontmatter';

export function setTitleInContent(content: string, title: string) {
  const trimmedTitle = title.trim() || 'Bez tytułu';
  const { frontmatter, body } = splitFrontmatter(content);
  const lines = body.split('\n');

  const firstContentIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstContentIndex >= 0 && /^#\s+/.test(lines[firstContentIndex].trim())) {
    lines[firstContentIndex] = `# ${trimmedTitle}`;
  } else {
    lines.splice(firstContentIndex >= 0 ? firstContentIndex : 0, 0, `# ${trimmedTitle}`, '');
  }

  const nextBody = lines.join('\n');
  const frontmatterLines = Object.entries(frontmatter).map(
    ([key, value]) => `${key}: ${value}`,
  );

  if (frontmatterLines.length === 0) {
    return nextBody;
  }

  return `---\n${frontmatterLines.join('\n')}\n---\n${nextBody}`;
}
