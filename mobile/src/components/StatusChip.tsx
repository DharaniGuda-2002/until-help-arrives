import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

const tones = {
  warning: { surface: 'warningSurface', text: 'onWarningSurface' },
  information: { surface: 'informationSurface', text: 'onInformationSurface' },
  success: { surface: 'successSurface', text: 'onSuccessSurface' },
} as const;

export function StatusChip({ label, tone }: { label: string; tone: keyof typeof tones }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[
        styles.chip,
        typography.caption,
        { backgroundColor: colors[tones[tone].surface], color: colors[tones[tone].text] },
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
});
