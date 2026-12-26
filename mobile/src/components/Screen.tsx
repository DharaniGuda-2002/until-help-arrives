import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget, spacing, typography } from '@/theme/tokens';

import { GetHelpNowButton } from './GetHelpNowButton';

interface ScreenProps {
  title: string;
  subtitle: string;
  /** Tab screens sit above the tab bar, which handles the bottom edge and Get Help Now. */
  kind: 'tab' | 'stack' | 'emergency';
  children?: ReactNode;
}

function BackButton() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={styles.back}
    >
      <Text style={[typography.label, { color: colors.primary }]}>‹ Back</Text>
    </Pressable>
  );
}

export function Screen({ title, subtitle, kind, children }: ScreenProps) {
  const { colors } = useTheme();
  const isTab = kind === 'tab';
  return (
    <SafeAreaView
      edges={isTab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {!isTab && <BackButton />}
        <View style={styles.heading}>
          <Text
            accessibilityRole="header"
            style={[typography.title, { color: colors.textPrimary }]}
          >
            {title}
          </Text>
          <Text style={[typography.small, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>
        {children}
      </ScrollView>
      {kind === 'stack' && (
        <View style={styles.footer}>
          <GetHelpNowButton />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.xl, gap: spacing.md },
  heading: { gap: spacing.xs },
  back: { minHeight: minTouchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  footer: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
});
