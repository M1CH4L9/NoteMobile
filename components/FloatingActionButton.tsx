import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CatFaceGlyph } from '@/components/decor/CatFaceGlyph';
import { PawGlyph } from '@/components/decor/PawGlyph';
import { ScalePressable } from '@/components/ui/ScalePressable';
import { hapticLight, hapticMedium } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

type FloatingActionButtonProps = {
  onPress: () => void;
  onLongPress?: () => void;
};

const SIZE = 60;

export function FloatingActionButton({ onPress, onLongPress }: FloatingActionButtonProps) {
  const { theme, resolvedCatFace } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        fab: {
          position: 'absolute',
          right: theme.spacing.md,
          bottom: insets.bottom + theme.spacing.md,
          width: SIZE,
          height: SIZE,
          borderRadius: theme.radii.full,
          overflow: 'hidden',
          ...theme.elevation.e2,
        },
        gradient: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [insets.bottom, theme],
  );

  return (
    <View style={styles.fab}>
      <ScalePressable
        onPress={() => {
          hapticLight();
          onPress();
        }}
        onLongPress={() => {
          if (!onLongPress) return;
          hapticMedium();
          onLongPress();
        }}
        scaleTo={0.9}
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="Nowa notatka"
        accessibilityHint="Przytrzymaj, aby zobaczyć więcej opcji">
        <LinearGradient
          colors={theme.colors.accentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}>
          {resolvedCatFace ? (
            <CatFaceGlyph
              size={30}
              color={theme.colors.textOnAccent}
              variant={resolvedCatFace}
            />
          ) : theme.personality.fab === 'paw' ? (
            <PawGlyph size={30} color={theme.colors.textOnAccent} />
          ) : (
            <MaterialIcons name="add" size={30} color={theme.colors.textOnAccent} />
          )}
        </LinearGradient>
      </ScalePressable>
    </View>
  );
}
