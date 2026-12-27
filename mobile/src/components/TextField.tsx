import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  size?: 'small' | 'large';
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  size = 'small',
}: TextFieldProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[typography.label, { color: colors.textPrimary }]}>{label.toUpperCase()}</Text>
      <TextInput
        accessibilityLabel={label}
        multiline
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          styles[size],
          typography.body,
          { backgroundColor: colors.card, borderColor: colors.border, color: colors.textPrimary },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.md },
  input: { padding: spacing.md, textAlignVertical: 'top', borderWidth: 1, borderRadius: radii.card },
  small: { minHeight: 56 },
  large: { minHeight: 152 },
});
