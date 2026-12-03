import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { motifShapes } from '@/components/decor/motifs';
import { Button } from '@/components/ui/Button';
import type { IconName } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme/ThemeContext';

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
  /** `search` swaps the note illustration for a magnifier. */
  variant?: 'notes' | 'search';
};

/**
 * Illustrated empty state. The artwork is drawn from theme colours and the
 * theme's own motif, so it belongs to whichever palette is active.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  variant = 'notes',
}: EmptyStateProps) {
  const { theme } = useTheme();
  const motif = theme.decorations.motif;
  const motifPath = motif === 'none' ? null : motifShapes[motif][0].path;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.xxl,
          gap: theme.spacing.sm,
        },
        art: { marginBottom: theme.spacing.sm },
        title: {
          ...theme.typography.title,
          color: theme.colors.textPrimary,
          textAlign: 'center',
        },
        description: {
          ...theme.typography.body,
          color: theme.colors.textSecondary,
          textAlign: 'center',
          maxWidth: 300,
        },
        action: { marginTop: theme.spacing.md },
      }),
    [theme],
  );

  return (
    <Animated.View entering={FadeInDown.duration(300)} style={styles.wrap}>
      <View style={styles.art}>
        <Svg width={148} height={148} viewBox="0 0 148 148">
          <Circle cx={74} cy={74} r={62} fill={theme.colors.accentSoft} />

          {variant === 'search' ? (
            <G>
              <Circle
                cx={68}
                cy={66}
                r={28}
                stroke={theme.colors.accent}
                strokeWidth={6}
                fill={theme.colors.surface}
              />
              <Path
                d="M89 87 L108 106"
                stroke={theme.colors.accent}
                strokeWidth={8}
                strokeLinecap="round"
              />
              <Path
                d="M57 62 h22 M57 74 h14"
                stroke={theme.colors.textTertiary}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </G>
          ) : theme.personality.art === 'cat' ? (
            <G>
              {/* Notebook the cat has claimed as a bed. */}
              <Rect
                x={30}
                y={84}
                width={88}
                height={30}
                rx={10}
                fill={theme.colors.surface}
                stroke={theme.colors.borderStrong}
                strokeWidth={3}
              />
              <Path
                d="M44 96 h34"
                stroke={theme.colors.textTertiary}
                strokeWidth={4}
                strokeLinecap="round"
              />
              {/* Curled body, tail wrapped around the front. */}
              <Path
                d="M38 86 C34 62 50 44 74 44 C98 44 114 62 110 86 Z"
                fill={theme.colors.accent}
              />
              <Path
                d="M110 86 C118 80 120 68 114 62 C112 70 110 78 106 82 Z"
                fill={theme.colors.accentDark}
              />
              {/* Head, tucked into the curl. */}
              <Path
                d="M52 60 L48 40 L64 50 C68 48 74 48 78 50 L94 40 L90 60 C94 66 94 74 90 79 C85 85 76 88 71 88 C66 88 57 85 52 79 C48 74 48 66 52 60 Z"
                fill={theme.colors.accentLight}
              />
              {/* Contented closed eyes and whiskers. */}
              <Path
                d="M60 68 C62.5 71 65.5 71 68 68 M74 68 C76.5 71 79.5 71 82 68"
                stroke={theme.colors.textPrimary}
                strokeWidth={2.6}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M46 72 h-8 M46 78 h-7 M96 72 h8 M96 78 h7"
                stroke={theme.colors.secondary}
                strokeWidth={2}
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G>
              <Rect
                x={44}
                y={38}
                width={62}
                height={76}
                rx={12}
                fill={theme.colors.surface}
                stroke={theme.colors.borderStrong}
                strokeWidth={3}
              />
              <Path
                d="M58 60 h34 M58 74 h34"
                stroke={theme.colors.textTertiary}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <Path
                d="M58 88 h20"
                stroke={theme.colors.accent}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </G>
          )}

          {motifPath ? (
            <>
              <G transform="translate(96 22) scale(0.34) rotate(18 50 50)">
                <Path d={motifPath} fill={theme.colors.accent} opacity={0.85} />
              </G>
              <G transform="translate(22 92) scale(0.24) rotate(-24 50 50)">
                <Path d={motifPath} fill={theme.colors.secondary} opacity={0.7} />
              </G>
            </>
          ) : null}
        </Svg>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          icon={actionIcon}
          onPress={onAction}
          size="lg"
          style={styles.action}
        />
      ) : null}
    </Animated.View>
  );
}
