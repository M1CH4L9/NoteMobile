import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { earGeometry, type CatEarStyle } from '@/components/decor/catStyles';

type CatEarsProps = {
  variant: CatEarStyle;
  /** Card fill and border, so the ears can be made of the same material. */
  surface: string;
  border: string;
  accent: string;
  /** Scales the whole pair down for the theme-preview miniatures. */
  scale?: number;
};

/**
 * The pair of ears above a pinned card. Rendered as two fixed-size boxes pinned
 * to their own corners, with the base tucked behind the card — the card paints
 * after these, so the overlap hides the join.
 */
export function CatEars({ variant, surface, border, accent, scale = 1 }: CatEarsProps) {
  const geometry = earGeometry[variant];
  const fill = geometry.fill === 'accent' ? accent : surface;
  const stroke =
    geometry.stroke === 'none' ? undefined : geometry.stroke === 'accent' ? accent : border;

  const box = {
    position: 'absolute' as const,
    top: 0,
    width: geometry.width * scale,
    height: (geometry.height + geometry.overlap) * scale,
  };
  // Constant in viewBox units, so the outline keeps its weight at any scale.
  const strokeWidth = 1.4 / scale;

  return (
    <>
      <Svg
        style={[box, { left: geometry.inset * scale }]}
        viewBox="0 0 40 40"
        pointerEvents="none">
        <Path d={geometry.left} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      </Svg>
      <Svg
        style={[box, { right: geometry.inset * scale }]}
        viewBox="0 0 40 40"
        pointerEvents="none">
        <Path d={geometry.right} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      </Svg>
    </>
  );
}

/** Layout the card must adopt so the ears meet it cleanly. */
export function earCardStyle(variant: CatEarStyle, accent: string) {
  const geometry = earGeometry[variant];
  return StyleSheet.flatten([
    {
      marginTop: geometry.height,
      borderTopLeftRadius: geometry.cornerRadius,
      borderTopRightRadius: geometry.cornerRadius,
    },
    geometry.accentBorder ? { borderColor: accent } : null,
  ]);
}
