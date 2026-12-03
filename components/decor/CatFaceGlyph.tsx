import Svg, { Path } from 'react-native-svg';

import type { CatFaceStyle } from '@/components/decor/catStyles';
import {
  catClosedEyesPath,
  catEyeDotsPath,
  catFaceHolesPath,
  catHeadPath,
  catNoseTickPath,
  catWhiskersPath,
} from '@/components/decor/glyphs';

type CatFaceGlyphProps = {
  size?: number;
  color: string;
  opacity?: number;
  variant?: CatFaceStyle;
};

/**
 * The cat on the FAB, in whichever style the reader picked.
 *
 * At 30px a punched-out eye is only ~4px across, which is why the outlined
 * variants exist — strokes hold their weight at small sizes where holes close up.
 */
export function CatFaceGlyph({
  size = 24,
  color,
  opacity,
  variant = 'happy',
}: CatFaceGlyphProps) {
  const outlined = variant === 'outline' || variant === 'happy';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {variant === 'filled' ? (
        <Path
          d={catWhiskersPath}
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
          opacity={opacity}
        />
      ) : null}

      <Path
        d={variant === 'filled' ? `${catHeadPath} ${catFaceHolesPath}` : catHeadPath}
        fill={outlined ? 'none' : color}
        fillRule="evenodd"
        stroke={outlined ? color : undefined}
        strokeWidth={outlined ? 7 : undefined}
        strokeLinejoin="round"
        opacity={opacity}
      />

      {variant === 'outline' ? (
        <>
          <Path d={catEyeDotsPath} fill={color} opacity={opacity} />
          <Path
            d={catNoseTickPath}
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
            opacity={opacity}
          />
        </>
      ) : null}

      {variant === 'happy' ? (
        <Path
          d={catClosedEyesPath}
          stroke={color}
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
          opacity={opacity}
        />
      ) : null}
    </Svg>
  );
}
