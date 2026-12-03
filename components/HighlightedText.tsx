import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { findMatchesInText } from '@/lib/notes/searchInNote';
import { useTheme } from '@/lib/theme/ThemeContext';

type HighlightRange = {
  start: number;
  end: number;
  active?: boolean;
};

type HighlightedTextProps = {
  text: string;
  searchQuery?: string;
  activeHighlight?: { start: number; end: number };
  highlightStart?: number;
  highlightEnd?: number;
  style?: object;
  highlightStyle?: object;
  activeHighlightStyle?: object;
  numberOfLines?: number;
};

function buildHighlightRanges(
  text: string,
  searchQuery: string | undefined,
  activeHighlight: { start: number; end: number } | undefined,
  legacyStart: number | undefined,
  legacyEnd: number | undefined,
): HighlightRange[] {
  if (searchQuery?.trim()) {
    return findMatchesInText(text, searchQuery).map((range) => ({
      ...range,
      active:
        activeHighlight !== undefined &&
        activeHighlight.start === range.start &&
        activeHighlight.end === range.end,
    }));
  }

  const hasLegacy =
    legacyStart !== undefined &&
    legacyEnd !== undefined &&
    legacyStart >= 0 &&
    legacyEnd > legacyStart &&
    legacyEnd <= text.length;

  if (!hasLegacy) return [];

  return [{ start: legacyStart, end: legacyEnd, active: true }];
}

export function HighlightedText({
  text,
  searchQuery,
  activeHighlight,
  highlightStart,
  highlightEnd,
  style,
  highlightStyle,
  activeHighlightStyle,
  numberOfLines,
}: HighlightedTextProps) {
  const { theme } = useTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        highlight: {
          backgroundColor: theme.colors.highlight,
          color: theme.colors.textPrimary,
          borderRadius: 4,
        },
        highlightActive: {
          backgroundColor: theme.colors.highlightActive,
        },
      }),
    [theme],
  );

  const ranges = buildHighlightRanges(
    text,
    searchQuery,
    activeHighlight,
    highlightStart,
    highlightEnd,
  );

  if (ranges.length === 0) {
    return (
      <Text style={style} numberOfLines={numberOfLines}>
        {text || ' '}
      </Text>
    );
  }

  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const range of sorted) {
    if (range.start > cursor) {
      nodes.push(text.slice(cursor, range.start));
    }

    nodes.push(
      <Text
        key={`${range.start}-${range.end}`}
        style={[
          styles.highlight,
          highlightStyle,
          range.active && styles.highlightActive,
          range.active && activeHighlightStyle,
        ]}>
        {text.slice(range.start, range.end)}
      </Text>,
    );
    cursor = range.end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {nodes}
    </Text>
  );
}
