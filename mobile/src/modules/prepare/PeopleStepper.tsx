import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget, radii, spacing, typography } from '@/theme/tokens';

interface PeopleStepperProps {
  /** Null means not set. */
  people: number | null;
  onChange: (people: number | null) => void;
}

const maxPeople = 30;

export function PeopleStepper({ people, onChange }: PeopleStepperProps) {
  const { colors } = useTheme();
  const count = people ?? 0;
  const step = (label: string, sign: string, next: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(Math.min(Math.max(next, 0), maxPeople) || null)}
      style={[styles.button, { backgroundColor: colors.primarySurface }]}
    >
      <Text style={[typography.title, { color: colors.primary }]}>{sign}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[typography.body, styles.label, { color: colors.textSecondary }]}>
        Number of people
      </Text>
      {step('Remove a person', '−', count - 1)}
      <Text
        accessibilityLabel={`Number of people: ${people ?? 'not set'}`}
        accessibilityLiveRegion="polite"
        style={[typography.heading, styles.count, { color: colors.textPrimary }]}
      >
        {people ?? '–'}
      </Text>
      {step('Add a person', '+', count + 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    paddingLeft: spacing.md,
    borderWidth: 1,
    borderRadius: radii.card,
  },
  label: { flex: 1 },
  count: { minWidth: 32, textAlign: 'center' },
  button: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
  },
});
