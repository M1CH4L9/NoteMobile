import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { CatEars } from '@/components/decor/CatEars';
import { CatFaceGlyph } from '@/components/decor/CatFaceGlyph';
import { earGeometry } from '@/components/decor/catStyles';
import { motifShapes } from '@/components/decor/motifs';
import { PawGlyph } from '@/components/decor/PawGlyph';
import { ScalePressable } from '@/components/ui/ScalePressable';
import type { AppTheme, ThemeId } from '@/constants/themes';
import { useTheme } from '@/lib/theme/ThemeContext';

type ThemePreviewCardProps = {
  option: AppTheme;
  active: boolean;
  /** Takes the id so the parent can pass one stable callback and keep `memo` working. */
  onSelect: (id: ThemeId) => void;
};

/**
 * A miniature of the notes screen rendered in the option's own palette —
 * background wash, motif, a note card, a chip and the FAB. Far more legible
 * than a row of colour swatches.
 */
function ThemePreviewCardBase({ option, active, onSelect }: ThemePreviewCardProps) {
  const { theme, resolvedCatFace, resolvedCatEars, catFace, catEars } = useTheme();
  const motif = option.decorations.motif;
  const motifPath = motif === 'none' ? null : motifShapes[motif][0].path;
  // The glyph styles are global, so preview this option's *colours* wearing the
  // reader's chosen shapes. `auto` still varies per option, hence the fallbacks.
  const earStyle =
    catEars === 'auto' ? (option.personality.pinned === 'ears' ? resolvedCatEars : null) : resolvedCatEars;
  const faceStyle =
    catFace === 'auto' ? (option.personality.fab === 'cat' ? resolvedCatFace : null) : resolvedCatFace;
  const fabKind = option.personality.fab;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: { flex: 1, gap: 6 },
        frame: {
          height: 104,
          borderRadius: theme.radii.md,
          borderWidth: 2,
          borderColor: active ? theme.colors.accent : theme.colors.border,
          overflow: 'hidden',
        },
        gradient: { flex: 1, padding: 9 },
        miniTitle: {
          width: 34,
          height: 6,
          borderRadius: 3,
          backgroundColor: option.colors.textPrimary,
          opacity: 0.85,
          marginBottom: 7,
        },
        miniChipRow: { flexDirection: 'row', gap: 4, marginBottom: 7 },
        miniChipActive: {
          width: 24,
          height: 8,
          borderRadius: 4,
          backgroundColor: option.colors.accent,
        },
        miniChip: {
          width: 18,
          height: 8,
          borderRadius: 4,
          backgroundColor: option.colors.surface,
          borderWidth: 0.5,
          borderColor: option.colors.border,
        },
        miniCardShell: {
          overflow: 'visible',
        },
        miniCard: {
          borderRadius: 7,
          backgroundColor: option.colors.surface,
          borderWidth: 0.5,
          borderColor: earStyle ? option.colors.accentSoft : option.colors.border,
          padding: 7,
          gap: 4,
          marginTop: earStyle ? earGeometry[earStyle].height * 0.28 : 0,
        },
        miniLineStrong: {
          width: '62%',
          height: 5,
          borderRadius: 3,
          backgroundColor: option.colors.textPrimary,
          opacity: 0.8,
        },
        miniLine: {
          width: '88%',
          height: 4,
          borderRadius: 2,
          backgroundColor: option.colors.textSecondary,
          opacity: 0.55,
        },
        miniTag: {
          width: 20,
          height: 6,
          borderRadius: 3,
          backgroundColor: option.colors.secondary,
          opacity: 0.75,
        },
        miniFab: {
          position: 'absolute',
          right: 8,
          bottom: 8,
          width: 22,
          height: 22,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
        },
        labelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
        emoji: { fontSize: 14, lineHeight: 18 },
        label: { ...theme.typography.bodyStrong, color: theme.colors.textPrimary, flex: 1 },
      }),
    [active, earStyle, option, theme],
  );

  return (
    <ScalePressable
      onPress={() => onSelect(option.id)}
      scaleTo={0.96}
      accessibilityRole="radio"
      accessibilityLabel={`Motyw ${option.label}. ${option.description}`}
      accessibilityState={{ selected: active }}
      style={styles.wrap}>
      {/*
        The miniature is static but expensive — two gradients, a motif, the ears
        and the FAB glyph, all SVG, times ten cards. Rasterising each one lets
        the sheet scroll as a texture blit instead of recompositing every frame.
      */}
      <View style={styles.frame} renderToHardwareTextureAndroid shouldRasterizeIOS>
        <LinearGradient
          colors={option.colors.backgroundGradient}
          locations={[0, 0.45, 1]}
          style={styles.gradient}>
          {motifPath ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width="100%" height="100%" viewBox="0 0 100 104">
                <G transform="translate(66 -6) scale(0.4) rotate(22 50 50)">
                  <Path
                    d={motifPath}
                    fill={option.colors.accent}
                    opacity={option.decorations.opacity * 3}
                  />
                </G>
                <G transform="translate(4 62) scale(0.3) rotate(-18 50 50)">
                  <Path
                    d={motifPath}
                    fill={option.colors.secondary}
                    opacity={option.decorations.opacity * 2.4}
                  />
                </G>
              </Svg>
            </View>
          ) : null}

          <View style={styles.miniTitle} />
          <View style={styles.miniChipRow}>
            <View style={styles.miniChipActive} />
            <View style={styles.miniChip} />
          </View>

          <View style={styles.miniCardShell}>
            {earStyle ? (
              <CatEars
                variant={earStyle}
                surface={option.colors.surface}
                border={option.colors.border}
                accent={option.colors.accent}
                scale={0.28}
              />
            ) : null}
            <View style={styles.miniCard}>
              <View style={styles.miniLineStrong} />
              <View style={styles.miniLine} />
              <View style={styles.miniTag} />
            </View>
          </View>

          <LinearGradient
            colors={option.colors.accentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.miniFab}>
            {faceStyle ? (
              <CatFaceGlyph
                size={13}
                color={option.colors.textOnAccent}
                variant={faceStyle}
              />
            ) : fabKind === 'paw' ? (
              <PawGlyph size={13} color={option.colors.textOnAccent} />
            ) : (
              <MaterialIcons name="add" size={13} color={option.colors.textOnAccent} />
            )}
          </LinearGradient>
        </LinearGradient>
      </View>

      <View style={styles.labelRow}>
        {active ? (
          <MaterialIcons name="check-circle" size={15} color={theme.colors.accent} />
        ) : null}
        <Text style={styles.emoji}>{option.emoji}</Text>
        <Text style={styles.label} numberOfLines={1}>
          {option.label}
        </Text>
      </View>
    </ScalePressable>
  );
}

export const ThemePreviewCard = memo(ThemePreviewCardBase);
