import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

interface AnswerOptionProps {
  letter: string;
  title: string;
  description: string;
  isChosen: boolean;
  onPress: () => void;
}

export function AnswerOption({ letter, title, description, isChosen, onPress }: AnswerOptionProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${letter}. ${title}. ${description}`}
      accessibilityState={{ checked: isChosen }}
      onPress={onPress}
      style={[
        styles.row,
        { backgroundColor: colors.card, borderColor: isChosen ? colors.primary : colors.border },
      ]}
    >
      <View
        style={[
          styles.letter,
          { backgroundColor: isChosen ? colors.primary : colors.primarySurface },
        ]}
      >
        <Text
          style={[typography.heading, { color: isChosen ? colors.onAction : colors.primary }]}
        >
          {letter}
        </Text>
      </View>
      <View style={styles.text}>
        <Text style={[typography.label, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[typography.small, { color: colors.textSecondary }]}>{description}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 2,
    borderRadius: radii.row,
  },
  letter: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
  },
  text: { flex: 1, gap: spacing.xxs },
});
