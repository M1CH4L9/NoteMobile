import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, type PropsWithChildren } from 'react';
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewProps,
} from 'react-native';
import Svg, { Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { motifShapes, type MotifShape } from '@/components/decor/motifs';
import type { AppTheme } from '@/constants/themes';
import { useTheme } from '@/lib/theme/ThemeContext';

function hashSeed(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash || 1;
}

function pseudoRandom(seed: number, index: number) {
  const x = Math.sin(seed * 0.0001 + index * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type ScatteredShape = MotifShape & {
  key: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
};

/**
 * Deterministic scatter — the same theme always produces the same wallpaper, so
 * it never reshuffles between renders or screens.
 */
function buildScatter(theme: AppTheme, width: number, height: number): ScatteredShape[] {
  const { motif, density, opacity } = theme.decorations;
  if (motif === 'none' || density === 0 || width === 0) return [];

  const shapes = motifShapes[motif];
  const seed = hashSeed(theme.id);

  return Array.from({ length: density }, (_, index) => {
    const shape = shapes[index % shapes.length];
    const scaleJitter = 0.6 + pseudoRandom(seed, index * 3) * 0.85;

    return {
      ...shape,
      key: `${theme.id}-${index}`,
      x: pseudoRandom(seed, index * 2) * width,
      y: pseudoRandom(seed, index * 7) * height,
      scale: (width / 100) * 0.16 * shape.weight * scaleJitter,
      rotation: pseudoRandom(seed, index * 11) * 360,
      opacity: opacity * (0.45 + pseudoRandom(seed, index * 5) * 0.75),
    };
  });
}

type ThemeBackdropProps = PropsWithChildren<ViewProps>;

/**
 * App-level wallpaper: soft vertical wash, optional header bloom, and the
 * theme's vector motifs. Mounted once under `ThemedRoot` so stack pushes do not
 * pay for a second full-screen SVG while the card slides.
 */
export function ThemeBackdrop({ children, style, ...props }: ThemeBackdropProps) {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();

  const scatter = useMemo(
    () => buildScatter(theme, width, height),
    [height, theme, width],
  );

  const { glow } = theme.decorations;
  const hasGlow = glow !== 'none';
  const isBold = glow === 'bold';
  const hasArtwork = hasGlow || scatter.length > 0;

  /**
   * Rasterised once: the SVG never changes unless the theme or window does, so
   * it is a perfect candidate for a hardware texture instead of recompositing
   * paths every frame.
   */
  const artwork = useMemo(() => {
    if (!hasArtwork) return null;

    return (
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        renderToHardwareTextureAndroid
        shouldRasterizeIOS>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {hasGlow ? (
            <>
              <Defs>
                <RadialGradient id="headerGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={theme.colors.glow} stopOpacity={1} />
                  <Stop offset="1" stopColor={theme.colors.glow} stopOpacity={0} />
                </RadialGradient>
                {isBold ? (
                  <RadialGradient id="cornerGlow" cx="50%" cy="50%" r="50%">
                    <Stop
                      offset="0"
                      stopColor={theme.colors.secondary}
                      stopOpacity={0.22}
                    />
                    <Stop offset="1" stopColor={theme.colors.secondary} stopOpacity={0} />
                  </RadialGradient>
                ) : null}
              </Defs>

              <Ellipse
                cx={width * (isBold ? 0.28 : 0.5)}
                cy={height * 0.05}
                rx={width * (isBold ? 1 : 0.85)}
                ry={height * (isBold ? 0.3 : 0.22)}
                fill="url(#headerGlow)"
              />

              {isBold ? (
                <Ellipse
                  cx={width * 0.92}
                  cy={height * 0.82}
                  rx={width * 0.75}
                  ry={height * 0.3}
                  fill="url(#cornerGlow)"
                />
              ) : null}
            </>
          ) : null}

          {scatter.map((shape) => (
            <G
              key={shape.key}
              transform={`translate(${shape.x - 50 * shape.scale} ${
                shape.y - 50 * shape.scale
              }) scale(${shape.scale}) rotate(${shape.rotation} 50 50)`}>
              <Path
                d={shape.path}
                fill={
                  shape.tint === 'secondary'
                    ? theme.colors.secondary
                    : theme.colors.accent
                }
                opacity={shape.opacity}
              />
            </G>
          ))}
        </Svg>
      </View>
    );
  }, [hasArtwork, hasGlow, height, isBold, scatter, theme, width]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }, style]} {...props}>
      <LinearGradient
        colors={theme.colors.backgroundGradient}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {artwork}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
