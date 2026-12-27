import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const resultText = {
  saved: 'Saved on this phone.',
  removed: 'Your saved details were removed.',
  failed: 'Your details could not be saved. Try again.',
};

interface SaveButtonProps<T> {
  label: string;
  /** What the form holds. The result disappears when it changes. */
  value: T;
  /** Resolves to false when there was nothing to keep. */
  save: (value: T) => Promise<boolean>;
}

export function SaveButton<T>({ label, value, save }: SaveButtonProps<T>) {
  const { colors } = useTheme();
  const [last, setLast] = useState<{ value: T; result: keyof typeof resultText }>();
  const result = last?.value === value ? last.result : undefined;

  const press = async () => {
    try {
      setLast({ value, result: (await save(value)) ? 'saved' : 'removed' });
    } catch {
      setLast({ value, result: 'failed' });
    }
  };

  return (
    <View style={styles.container}>
      <Button label={label} onPress={() => void press()} />
      {result && (
        <Text
          accessibilityRole={result === 'failed' ? 'alert' : undefined}
          accessibilityLiveRegion="polite"
          style={[
            typography.label,
            { color: result === 'failed' ? colors.emergency : colors.textPrimary },
          ]}
        >
          {resultText[result]}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ container: { gap: spacing.sm } });
