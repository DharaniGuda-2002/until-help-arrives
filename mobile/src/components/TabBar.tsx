import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { LucideIcon } from 'lucide-react-native';
import BookOpen from 'lucide-react-native/icons/book-open';
import House from 'lucide-react-native/icons/house';
import MapPin from 'lucide-react-native/icons/map-pin';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radii, spacing, typography } from '@/theme/tokens';

import { GetHelpNowButton } from './GetHelpNowButton';

const tabs: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Home', icon: House },
  'prepare/index': { label: 'Prepare', icon: BookOpen },
  'map/index': { label: 'Map', icon: MapPin },
};

export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const onHome = state.routes[state.index].name === 'index';
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, spacing.lg) },
      ]}
    >
      {/* Home shows Get Help Now in its own card. */}
      {!onHome && <GetHelpNowButton />}
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) return null;
          const selected = state.index === index;
          const color = selected ? colors.navActive : colors.navInactive;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              onPress={() => navigateToTab(route.key)}
              style={styles.tab}
            >
              <tab.icon size={20} color={color} strokeWidth={selected ? 2.5 : 2} />
              <Text
                style={[
                  typography.caption,
                  { color, fontFamily: selected ? fonts.semiBold : fonts.medium },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs, gap: spacing.sm },
  bar: { flexDirection: 'row', padding: spacing.xs, borderWidth: 1, borderRadius: radii.notice },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
});
