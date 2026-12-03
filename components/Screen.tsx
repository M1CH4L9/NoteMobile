import { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/lib/theme/ThemeContext';

type ScreenProps = PropsWithChildren<
  ViewProps & {
    padded?: boolean;
    /** Skip the bottom inset when the screen manages it itself (e.g. a docked toolbar). */
    edgeToEdgeBottom?: boolean;
    /**
     * Solid theme background so a sliding card occludes the screen underneath.
     * Leave false on the list so the shared root wallpaper shows through.
     */
    opaque?: boolean;
  }
>;

/**
 * Layout chrome only. Wallpaper lives once under `ThemedRoot` so a stack push
 * does not mount a second gradient/SVG behind the sliding card.
 */
export function Screen({
  children,
  style,
  padded = true,
  edgeToEdgeBottom = false,
  opaque = false,
  ...props
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: opaque ? theme.colors.background : 'transparent',
          paddingTop: insets.top,
          paddingBottom: edgeToEdgeBottom ? 0 : insets.bottom,
          paddingHorizontal: padded ? theme.spacing.md : 0,
        },
        style,
      ]}
      {...props}>
      {children}
    </View>
  );
}
