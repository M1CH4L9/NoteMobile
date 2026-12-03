export type ParsedDate = {
  date: Date;
  matchedText: string;
  labelText: string;
};

const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?\b/;
const EU_DOT_DATE = /\b(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?\b/;
const EU_SLASH_DATE = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?\b/;

function buildDate(
  year: number,
  month: number,
  day: number,
  hour?: string,
  minute?: string,
): Date | null {
  const date = new Date(
    year,
    month - 1,
    day,
    hour ? Number(hour) : 9,
    minute ? Number(minute) : 0,
    0,
    0,
  );

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function parseMatch(
  text: string,
  match: RegExpMatchArray,
  kind: 'iso' | 'eu',
): ParsedDate | null {
  let date: Date | null = null;

  if (kind === 'iso') {
    date = buildDate(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      match[4],
      match[5],
    );
  } else {
    date = buildDate(
      Number(match[3]),
      Number(match[2]),
      Number(match[1]),
      match[4],
      match[5],
    );
  }

  if (!date) return null;

  const matchedText = match[0];
  const labelText = text.replace(matchedText, '').replace(/\s+/g, ' ').trim();

  return { date, matchedText, labelText };
}

export function parseDateFromText(text: string): ParsedDate | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const iso = trimmed.match(ISO_DATE);
  if (iso) return parseMatch(trimmed, iso, 'iso');

  const dot = trimmed.match(EU_DOT_DATE);
  if (dot) return parseMatch(trimmed, dot, 'eu');

  const slash = trimmed.match(EU_SLASH_DATE);
  if (slash) return parseMatch(trimmed, slash, 'eu');

  return null;
}

export function taskHasDate(text: string) {
  return parseDateFromText(text) !== null;
}
