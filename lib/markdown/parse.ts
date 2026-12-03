import { splitFrontmatter } from '@/lib/markdown/frontmatter';

const TASK_LINE = /^(\s*[-*]\s+)\[([ xX])\](\s+)(.*)$/;

export function extractTitle(content: string, fallback = 'Bez tytułu') {
  const lines = splitFrontmatter(content).body.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const heading = trimmed.match(/^#\s+(.+)$/);
    if (heading?.[1]) {
      return heading[1].trim();
    }

    if (!trimmed.startsWith('- [') && !trimmed.startsWith('* [')) {
      return trimmed.slice(0, 80);
    }
  }

  return fallback;
}

export function extractPreview(content: string) {
  // Splitting here is what strips the YAML fence — without it "---" itself
  // becomes the preview text.
  return extractPreviewFromBody(splitFrontmatter(content).body);
}

/** For callers that have already split the content — see `NoteListItem`. */
export function extractPreviewFromBody(body: string) {
  const lines = body.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^#+\s+/.test(trimmed)) continue;

    const task = trimmed.match(/^\s*[-*]\s+\[[ xX]\]\s+(.*)$/);
    if (task?.[1]) {
      return task[1].trim();
    }

    // Strip inline markers so the list preview reads as prose, not source.
    return trimmed.replace(/\*\*|~~|`|<\/?u>/g, '').slice(0, 120);
  }

  return 'Pusta notatka';
}

/**
 * Constructing an `Intl.DateTimeFormat` is one of the most expensive things you
 * can do in Hermes, and these run once per list row. Built lazily and kept —
 * they are stateless, so a module-level instance is safe to share.
 */
let dateTimeFormatter: Intl.DateTimeFormat | undefined;
let dayMonthFormatter: Intl.DateTimeFormat | undefined;
let dayMonthYearFormatter: Intl.DateTimeFormat | undefined;

export function formatDate(timestamp: number) {
  dateTimeFormatter ??= new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return dateTimeFormatter.format(new Date(timestamp));
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * "teraz" / "12 min" / "3 godz." / "wczoraj" for anything recent, falling back
 * to an absolute date once a note is more than a week old.
 */
export function formatRelativeDate(timestamp: number, now = Date.now()) {
  const elapsed = now - timestamp;

  if (elapsed < 0) return formatDate(timestamp);
  if (elapsed < MINUTE) return 'teraz';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min temu`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} godz. temu`;
  if (elapsed < 2 * DAY) return 'wczoraj';
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)} dni temu`;

  const date = new Date(timestamp);

  if (date.getFullYear() === new Date(now).getFullYear()) {
    dayMonthFormatter ??= new Intl.DateTimeFormat('pl-PL', {
      day: 'numeric',
      month: 'short',
    });
    return dayMonthFormatter.format(date);
  }

  dayMonthYearFormatter ??= new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return dayMonthYearFormatter.format(date);
}
