import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget, radii, spacing, typography } from '@/theme/tokens';

interface ChoiceRowProps<T> {
  /** Read by screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  /** Undefined when nothing is chosen yet. */
  value: T | undefined;
  onChange: (value: T) => void;
}

/** A choice of exactly one option. */
export function ChoiceRow<T>({ label, options, value, onChange }: ChoiceRowProps<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const isChosen = option.value === value;
        return (
          <Pressable
            key={option.label}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isChosen }}
            onPress={() => onChange(option.value)}
            style={[
              styles.option,
              {
                backgroundColor: isChosen ? colors.primary : colors.card,
                borderColor: isChosen ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                typography.label,
                { color: isChosen ? colors.onAction : colors.textSecondary },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  option: {
    minHeight: minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radii.row,
  },
});
