import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

// Placeholder until the navigation and Home workflow.
export default function Index() {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={styles.screen}>
      <Text accessibilityRole="header" style={[typography.title, { color: colors.textPrimary }]}>
        Until Help Arrives
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        Early development build. No emergency guidance is available yet.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: spacing.xl, gap: spacing.sm },
});
