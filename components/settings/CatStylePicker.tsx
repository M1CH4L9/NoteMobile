import { MaterialIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CatEars } from '@/components/decor/CatEars';
import { CatFaceGlyph } from '@/components/decor/CatFaceGlyph';
import {
  catEarOptions,
  catFaceOptions,
  defaultCatEars,
  defaultCatFace,
  earGeometry,
} from '@/components/decor/catStyles';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

/**
 * Swatch pickers for the cat face on the FAB and the ears on pinned notes.
 *
 * Each swatch draws the real glyph in the live palette rather than naming it,
 * because these are shapes — a word like "Kontur" tells you nothing until you
 * see it. "Motyw" defers to whatever the current palette asked for.
 */
/** Shrinks a full-size ear pair down to swatch scale. */
const EAR_PREVIEW_SCALE = 0.55;
const EAR_PREVIEW_WIDTH = 62;

export function CatStylePicker() {
  const { theme, catFace, catEars, setCatFace, setCatEars } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        label: {
          ...theme.typography.label,
          color: theme.colors.textTertiary,
          textTransform: 'uppercase',
        },
        rail: { gap: theme.spacing.sm, paddingRight: theme.spacing.md },
        railScroll: { flexGrow: 0, flexShrink: 0, marginBottom: theme.spacing.lg },
        swatch: {
          width: 74,
          gap: 6,
          alignItems: 'center',
        },
        stage: {
          width: 74,
          height: 60,
          borderRadius: theme.radii.md,
          borderWidth: 1.5,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        stageActive: {
          borderColor: theme.colors.accent,
          backgroundColor: theme.colors.accentSoft,
        },
        swatchLabel: {
          ...theme.typography.caption,
          color: theme.colors.textSecondary,
          textAlign: 'center',
        },
        swatchLabelActive: {
          color: theme.colors.accent,
          fontWeight: '700',
        },
        // Miniature of a pinned card, so the ears are judged in context.
        earStage: { width: EAR_PREVIEW_WIDTH },
        earCard: {
          height: 22,
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.border,
          borderBottomLeftRadius: 6,
          borderBottomRightRadius: 6,
        },
      }),
    [theme],
  );

  const renderFace = (option: (typeof catFaceOptions)[number]) => {
    const active = catFace === option.id;
    const variant = option.id === 'auto' ? defaultCatFace : option.id;

    return (
      <ScalePressable
        key={option.id}
        scaleTo={0.94}
        accessibilityRole="radio"
        accessibilityState={{ selected: active }}
        accessibilityLabel={`Pysk kotka: ${option.label}`}
        onPress={() => {
          hapticLight();
          setCatFace(option.id);
        }}
        style={styles.swatch}>
        <View style={[styles.stage, active && styles.stageActive]}>
          {option.id === 'auto' ? (
            <MaterialIcons name="auto-awesome" size={24} color={theme.colors.accent} />
          ) : (
            <CatFaceGlyph size={34} color={theme.colors.accent} variant={variant} />
          )}
        </View>
        <Text style={[styles.swatchLabel, active && styles.swatchLabelActive]}>
          {option.label}
        </Text>
      </ScalePressable>
    );
  };

  const renderEars = (option: (typeof catEarOptions)[number]) => {
    const active = catEars === option.id;
    const variant = option.id === 'auto' ? defaultCatEars : option.id;

    return (
      <ScalePressable
        key={option.id}
        scaleTo={0.94}
        accessibilityRole="radio"
        accessibilityState={{ selected: active }}
        accessibilityLabel={`Uszy przypiętej notatki: ${option.label}`}
        onPress={() => {
          hapticLight();
          setCatEars(option.id);
        }}
        style={styles.swatch}>
        <View style={[styles.stage, active && styles.stageActive]}>
          {option.id === 'auto' ? (
            <MaterialIcons name="auto-awesome" size={24} color={theme.colors.accent} />
          ) : (
            <View style={styles.earStage}>
              <CatEars
                variant={variant}
                surface={theme.colors.surfaceElevated}
                border={theme.colors.border}
                accent={theme.colors.accent}
                scale={EAR_PREVIEW_SCALE}
              />
              {/* Pushed down by the ears' visible height, exactly as the real
                  card is — without this the card covered them completely. */}
              <View
                style={[
                  styles.earCard,
                  {
                    marginTop: earGeometry[variant].height * EAR_PREVIEW_SCALE,
                    borderTopLeftRadius:
                      earGeometry[variant].cornerRadius * EAR_PREVIEW_SCALE,
                    borderTopRightRadius:
                      earGeometry[variant].cornerRadius * EAR_PREVIEW_SCALE,
                    borderColor: earGeometry[variant].accentBorder
                      ? theme.colors.accent
                      : theme.colors.border,
                  },
                ]}
              />
            </View>
          )}
        </View>
        <Text style={[styles.swatchLabel, active && styles.swatchLabelActive]}>
          {option.label}
        </Text>
      </ScalePressable>
    );
  };

  return (
    <>
      <View style={styles.header}>
        <MaterialIcons name="pets" size={15} color={theme.colors.textTertiary} />
        <Text style={styles.label}>Pysk kotka</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.railScroll}
        contentContainerStyle={styles.rail}>
        {catFaceOptions.map(renderFace)}
      </ScrollView>

      <View style={styles.header}>
        <MaterialIcons name="push-pin" size={15} color={theme.colors.textTertiary} />
        <Text style={styles.label}>Uszy przypiętych</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.railScroll}
        contentContainerStyle={styles.rail}>
        {catEarOptions.map(renderEars)}
      </ScrollView>
    </>
  );
}
