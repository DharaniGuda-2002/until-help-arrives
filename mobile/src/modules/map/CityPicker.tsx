import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { City } from '@/modules/knowledge/release';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget, radii, spacing, typography } from '@/theme/tokens';

import { cityNames } from './resources';

interface CityPickerProps {
  /** Undefined means both cities. */
  city: City | undefined;
  onChange: (city: City | undefined) => void;
}

const options = [
  { city: undefined, label: 'Raleigh–Durham' },
  { city: 'raleigh', label: cityNames.raleigh },
  { city: 'durham', label: cityNames.durham },
] as const;

export function CityPicker({ city, onChange }: CityPickerProps) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Area" style={styles.row}>
      {options.map((option) => {
        const isChosen = option.city === city;
        return (
          <Pressable
            key={option.label}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isChosen }}
            onPress={() => onChange(option.city)}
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
