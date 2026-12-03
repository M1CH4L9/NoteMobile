import 'react-native-gesture-handler';
import 'react-native-reanimated';

import { enableFreeze } from 'react-native-screens';
// Keep screens painted during native pop — freezing the outgoing note blanked it
// before slide_from_right finished (fast hide + gap). Enter animation unchanged.
enableFreeze(false);

import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeBackdrop } from '@/components/decor/ThemeBackdrop';
import { appFontMap } from '@/constants/design/fonts';
import { getDatabase } from '@/lib/db/database';
import { duration } from '@/lib/motion';
import { AppThemeProvider, useTheme } from '@/lib/theme/ThemeContext';
import { createNavigationTheme } from '@/lib/theme/navigation';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

/**
 * Single shared wallpaper for the whole app, plus a wash when the theme changes
 * so switching palettes reads as a cross-fade instead of a hard cut.
 */
function ThemedRoot({ children }: { children: ReactNode }) {
  const { theme, themeId } = useTheme();
  const veil = useSharedValue(0);
  const previousThemeId = useRef(themeId);

  useEffect(() => {
    if (previousThemeId.current === themeId) return;
    previousThemeId.current = themeId;

    veil.value = 1;
    veil.value = withTiming(0, { duration: duration.slow });
  }, [themeId, veil]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));

  return (
    <ThemeBackdrop style={styles.fill}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.background },
          veilStyle,
        ]}
      />
    </ThemeBackdrop>
  );
}

/** Holds the splash screen until fonts, the stored theme and the DB are all ready. */
function SplashGate({ children }: { children: ReactNode }) {
  const { isReady: themeReady } = useTheme();
  const [fontsLoaded, fontError] = useFonts(appFontMap);
  const [dbReady, setDbReady] = useState(false);
  const hidden = useRef(false);

  useEffect(() => {
    let active = true;
    getDatabase()
      .catch((error) => console.error('Failed to open database:', error))
      .finally(() => {
        if (active) setDbReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const ready = themeReady && dbReady && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (!ready || hidden.current) return;
    hidden.current = true;
    SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return <>{children}</>;
}

function AppNavigation() {
  const { theme } = useTheme();
  const navigationTheme = useMemo(() => createNavigationTheme(theme), [theme]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.statusBarStyle} backgroundColor={theme.colors.background} />
      {/*
        Native stack — UI-thread slide (~120 Hz). Note is a transparentModal so
        the list stays painted underneath; exit slides the still-mounted note
        off (see NoteCloseTransition) without remounting / overlay blink.
      */}
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          gestureEnabled: true,
          freezeOnBlur: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}>
        <Stack.Screen
          name="index"
          options={{
            title: 'Notatki',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen
          name="note/[id]"
          options={{
            title: 'Edytor',
            presentation: 'transparentModal',
            animation: 'slide_from_right',
            freezeOnBlur: false,
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <KeyboardProvider>
        <SafeAreaProvider style={styles.fill}>
          <AppThemeProvider>
            <ThemedRoot>
              <SplashGate>
                <AppNavigation />
              </SplashGate>
            </ThemedRoot>
          </AppThemeProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
