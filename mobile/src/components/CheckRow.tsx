import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget, radii, spacing, typography } from '@/theme/tokens';

interface CheckRowProps {
  label: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}

export function CheckRow({ label, isChecked, onChange }: CheckRowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: isChecked }}
      onPress={() => onChange(!isChecked)}
      style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View
        style={[
          styles.box,
          {
            backgroundColor: isChecked ? colors.primary : colors.card,
            borderColor: isChecked ? colors.primary : colors.textMuted,
          },
        ]}
      >
        {isChecked && <Check size={16} color={colors.onAction} />}
      </View>
      <Text style={[typography.body, styles.label, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.row,
  },
  box: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 6,
  },
  label: { flex: 1 },
});
