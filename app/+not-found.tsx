import { Link, Stack } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { useTheme } from '@/lib/theme/ThemeContext';

export default function NotFoundScreen() {
  const { theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
        },
        title: {
          ...theme.typography.title,
          color: theme.colors.textPrimary,
        },
        link: {
          marginTop: theme.spacing.sm,
          paddingVertical: theme.spacing.md,
        },
        linkText: {
          ...theme.typography.bodyStrong,
          color: theme.colors.accent,
        },
      }),
    [theme],
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Nie znaleziono' }} />
      <Screen>
        <View style={styles.container}>
          <Text style={styles.title}>Ten ekran nie istnieje.</Text>
          <Link href="/" style={styles.link}>
            <Text style={styles.linkText}>Wróć do notatek</Text>
          </Link>
        </View>
      </Screen>
    </>
  );
}
