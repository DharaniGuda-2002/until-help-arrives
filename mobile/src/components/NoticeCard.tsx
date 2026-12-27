import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

interface NoticeCardProps {
  title: string;
  text: string;
  tone: keyof typeof tones;
  children?: ReactNode;
}

const tones = {
  emergency: { surface: 'emergencySurface', text: 'onEmergencySurface' },
  warning: { surface: 'warningSurface', text: 'onWarningSurface' },
  primary: { surface: 'primarySurface', text: 'textPrimary' },
  information: { surface: 'informationSurface', text: 'onInformationSurface' },
} as const;

export function NoticeCard({ title, text, tone, children }: NoticeCardProps) {
  const { colors } = useTheme();
  const color = colors[tones[tone].text];
  return (
    <View
      testID={`notice-${title}`}
      style={[styles.card, { backgroundColor: colors[tones[tone].surface] }]}
    >
      <Text accessibilityRole="header" style={[typography.heading, { color }]}>
        {title}
      </Text>
      <Text style={[typography.small, { color }]}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xs, borderRadius: radii.notice },
});
