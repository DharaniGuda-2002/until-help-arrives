import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

interface DetailCardProps {
  title: string;
  text: string;
  /** For text the user may want to copy. It is never a link. */
  selectable?: boolean;
}

export function DetailCard({ title, text, selectable }: DetailCardProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[typography.label, { color: colors.textPrimary }]}>{title}</Text>
      <Text selectable={selectable} style={[typography.body, { color: colors.textSecondary }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xxs, borderWidth: 1, borderRadius: radii.row },
});
