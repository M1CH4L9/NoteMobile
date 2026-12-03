import Svg, { Path } from 'react-native-svg';

import { pawPath } from '@/components/decor/glyphs';

type PawGlyphProps = {
  size?: number;
  color: string;
  opacity?: number;
};

/** Paw print sized like an icon — used for checkmarks, pin badges, and accents. */
export function PawGlyph({ size = 24, color, opacity }: PawGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={pawPath} fill={color} opacity={opacity} />
    </Svg>
  );
}
