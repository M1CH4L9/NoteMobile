import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useMemo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { CatStylePicker } from '@/components/settings/CatStylePicker';
import { ThemePreviewCard } from '@/components/settings/ThemePreviewCard';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { darkThemes, lightThemes, type AppTheme, type ThemeId } from '@/constants/themes';
import { hapticLight, hapticSuccess } from '@/lib/haptics';
import { useTheme } from '@/lib/theme/ThemeContext';

type SettingsSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function SettingsSheet({ visible, onClose }: SettingsSheetProps) {
  const { theme, themeId, mode, systemLightId, systemDarkId, setThemeId, setMode } = useTheme();
  const followSystem = mode === 'system';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        systemRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          padding: theme.spacing.md,
          marginBottom: theme.spacing.lg,
        },
        systemText: { flex: 1, gap: 2 },
        systemLabel: { ...theme.typography.bodyStrong, color: theme.colors.textPrimary },
        systemHint: { ...theme.typography.caption, color: theme.colors.textSecondary },
        groupHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        groupLabel: {
          ...theme.typography.label,
          color: theme.colors.textTertiary,
          textTransform: 'uppercase',
        },
        grid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.md,
          marginBottom: theme.spacing.lg,
        },
        // Two per row; the gap is subtracted through the wrapper's flexBasis.
        cell: { width: '47%' },
        divider: {
          height: 1,
          backgroundColor: theme.colors.border,
          marginBottom: theme.spacing.lg,
        },
      }),
    [theme],
  );

  /** Stable, so the memoised preview cards are not all re-rendered on every tap. */
  const handleSelectTheme = useCallback(
    (id: ThemeId) => {
      hapticLight();
      setThemeId(id);
      hapticSuccess();
    },
    [setThemeId],
  );

  /**
   * In system mode each group highlights its own half of the pair, so it's
   * clear which theme applies in light and which in dark.
   */
  const selectedIn = (group: AppTheme[]) => {
    if (!followSystem) return themeId;
    return group[0]?.isDark ? systemDarkId : systemLightId;
  };

  const renderGroup = (label: string, icon: 'light-mode' | 'dark-mode', group: AppTheme[]) => {
    const selected = selectedIn(group);

    return (
      <>
        <View style={styles.groupHeader}>
          <MaterialIcons name={icon} size={15} color={theme.colors.textTertiary} />
          <Text style={styles.groupLabel}>{label}</Text>
        </View>
        <View style={styles.grid}>
          {group.map((option) => (
            <View key={option.id} style={styles.cell}>
              <ThemePreviewCard
                option={option}
                active={option.id === selected}
                onSelect={handleSelectTheme}
              />
            </View>
          ))}
        </View>
      </>
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Wygląd"
      subtitle="Motyw, pysk kotka i uszy przypiętych notatek"
      scrollable>
      <View style={styles.systemRow}>
        <MaterialIcons name="brightness-auto" size={22} color={theme.colors.accent} />
        <View style={styles.systemText}>
          <Text style={styles.systemLabel}>Podążaj za systemem</Text>
          <Text style={styles.systemHint}>
            {followSystem
              ? 'Osobny motyw dla trybu jasnego i ciemnego'
              : 'Zawsze używaj jednego motywu'}
          </Text>
        </View>
        <Switch
          value={followSystem}
          onValueChange={(next) => {
            hapticLight();
            setMode(next ? 'system' : 'manual');
          }}
          trackColor={{ false: theme.colors.borderStrong, true: theme.colors.accent }}
          thumbColor={theme.colors.surface}
          accessibilityLabel="Podążaj za motywem systemu"
        />
      </View>

      {renderGroup('Jasne', 'light-mode', lightThemes)}
      {renderGroup('Ciemne', 'dark-mode', darkThemes)}

      <View style={styles.divider} />
      <CatStylePicker />
    </BottomSheet>
  );
}
