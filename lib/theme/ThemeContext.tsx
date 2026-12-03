import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  catEarOptions,
  catFaceOptions,
  defaultCatEars,
  defaultCatFace,
  type CatEarSetting,
  type CatEarStyle,
  type CatFaceSetting,
  type CatFaceStyle,
} from '@/components/decor/catStyles';
import {
  defaultDarkThemeId,
  defaultLightThemeId,
  resolveThemeId,
  themes,
  type AppTheme,
  type ThemeId,
} from '@/constants/themes';

const KEYS = {
  /** Pre-rebuild key; still the manual selection, so old prefs migrate in place. */
  manual: 'notepad-mobile-theme',
  systemLight: 'notepad-mobile-theme-light',
  systemDark: 'notepad-mobile-theme-dark',
  mode: 'notepad-mobile-theme-mode',
  catFace: 'notepad-mobile-cat-face',
  catEars: 'notepad-mobile-cat-ears',
} as const;

function parseCatFace(value: string | null | undefined): CatFaceSetting {
  return catFaceOptions.some((option) => option.id === value)
    ? (value as CatFaceSetting)
    : 'auto';
}

function parseCatEars(value: string | null | undefined): CatEarSetting {
  return catEarOptions.some((option) => option.id === value)
    ? (value as CatEarSetting)
    : 'auto';
}

/**
 * `manual` pins one theme. `system` pairs a light theme with a dark one and
 * follows the OS appearance.
 */
export type ThemeMode = 'manual' | 'system';

type ThemeContextValue = {
  /** The theme in use right now, already resolved for system mode. */
  theme: AppTheme;
  themeId: ThemeId;
  mode: ThemeMode;
  /** Light half of the system pair. */
  systemLightId: ThemeId;
  /** Dark half of the system pair. */
  systemDarkId: ThemeId;
  /**
   * Picks a theme. In manual mode it becomes the pinned theme; in system mode
   * it replaces whichever half of the pair matches its polarity.
   */
  setThemeId: (id: ThemeId) => void;
  setMode: (mode: ThemeMode) => void;
  /** Raw preferences, including `auto`. Use these to drive the settings UI. */
  catFace: CatFaceSetting;
  catEars: CatEarSetting;
  setCatFace: (style: CatFaceSetting) => void;
  setCatEars: (style: CatEarSetting) => void;
  /**
   * Preferences resolved against the current theme. `null` means this theme
   * does not want a cat here and the reader has not asked for one either.
   */
  resolvedCatFace: CatFaceStyle | null;
  resolvedCatEars: CatEarStyle | null;
  isReady: boolean;
};

const fallbackTheme = themes[defaultDarkThemeId];

const ThemeContext = createContext<ThemeContextValue>({
  theme: fallbackTheme,
  themeId: defaultDarkThemeId,
  mode: 'manual',
  systemLightId: defaultLightThemeId,
  systemDarkId: defaultDarkThemeId,
  setThemeId: () => {},
  setMode: () => {},
  catFace: 'auto',
  catEars: 'auto',
  setCatFace: () => {},
  setCatEars: () => {},
  resolvedCatFace: null,
  resolvedCatEars: null,
  isReady: false,
});

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('manual');
  const [manualId, setManualId] = useState<ThemeId>(defaultDarkThemeId);
  const [systemLightId, setSystemLightId] = useState<ThemeId>(defaultLightThemeId);
  const [systemDarkId, setSystemDarkId] = useState<ThemeId>(defaultDarkThemeId);
  const [catFace, setCatFaceState] = useState<CatFaceSetting>('auto');
  const [catEars, setCatEarsState] = useState<CatEarSetting>('auto');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const stored = await AsyncStorage.multiGet([
          KEYS.manual,
          KEYS.systemLight,
          KEYS.systemDark,
          KEYS.mode,
          KEYS.catFace,
          KEYS.catEars,
        ]);
        if (!active) return;

        const value = (key: string) => stored.find(([k]) => k === key)?.[1];

        // `resolveThemeId` maps the retired dark/cute/cute-dark ids forward.
        setManualId(resolveThemeId(value(KEYS.manual)) ?? defaultDarkThemeId);
        setSystemLightId(resolveThemeId(value(KEYS.systemLight)) ?? defaultLightThemeId);
        setSystemDarkId(resolveThemeId(value(KEYS.systemDark)) ?? defaultDarkThemeId);
        setModeState(value(KEYS.mode) === 'system' ? 'system' : 'manual');
        setCatFaceState(parseCatFace(value(KEYS.catFace)));
        setCatEarsState(parseCatEars(value(KEYS.catEars)));
      } finally {
        if (active) setIsReady(true);
      }
    }

    loadTheme();

    return () => {
      active = false;
    };
  }, []);

  const setThemeId = useCallback(
    (id: ThemeId) => {
      if (mode === 'manual') {
        setManualId(id);
        void AsyncStorage.setItem(KEYS.manual, id);
        return;
      }

      if (themes[id].isDark) {
        setSystemDarkId(id);
        void AsyncStorage.setItem(KEYS.systemDark, id);
      } else {
        setSystemLightId(id);
        void AsyncStorage.setItem(KEYS.systemLight, id);
      }
    },
    [mode],
  );

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void AsyncStorage.setItem(KEYS.mode, next);
  }, []);

  const setCatFace = useCallback((style: CatFaceSetting) => {
    setCatFaceState(style);
    void AsyncStorage.setItem(KEYS.catFace, style);
  }, []);

  const setCatEars = useCallback((style: CatEarSetting) => {
    setCatEarsState(style);
    void AsyncStorage.setItem(KEYS.catEars, style);
  }, []);

  const themeId = useMemo<ThemeId>(() => {
    if (mode === 'manual') return manualId;
    return systemScheme === 'dark' ? systemDarkId : systemLightId;
  }, [manualId, mode, systemDarkId, systemLightId, systemScheme]);

  const theme = themes[themeId] ?? fallbackTheme;

  // An explicit pick wins everywhere, so choosing a cat on a non-cat palette
  // gives you one. `auto` defers to the theme, which may want no cat at all.
  const resolvedCatFace =
    catFace === 'auto' ? (theme.personality.fab === 'cat' ? defaultCatFace : null) : catFace;
  const resolvedCatEars =
    catEars === 'auto' ? (theme.personality.pinned === 'ears' ? defaultCatEars : null) : catEars;

  const value = useMemo(
    () => ({
      theme,
      themeId,
      mode,
      systemLightId,
      systemDarkId,
      setThemeId,
      setMode,
      catFace,
      catEars,
      setCatFace,
      setCatEars,
      resolvedCatFace,
      resolvedCatEars,
      isReady,
    }),
    [
      catEars,
      catFace,
      isReady,
      mode,
      resolvedCatEars,
      resolvedCatFace,
      setCatEars,
      setCatFace,
      setMode,
      setThemeId,
      systemDarkId,
      systemLightId,
      theme,
      themeId,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
