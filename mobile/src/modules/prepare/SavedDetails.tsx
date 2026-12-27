import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

interface SavedDetailsProps<T> {
  /** Must not change between renders. */
  load: () => Promise<T>;
  errorText: string;
  children: (saved: T) => ReactNode;
}

/**
 * Loads each time the screen is opened or returned to. A form keeps its own copy.
 * Shows nothing over details it could not read, so that they are not overwritten.
 */
export function SavedDetails<T>({ load, errorText, children }: SavedDetailsProps<T>) {
  const { colors } = useTheme();
  const [saved, setSaved] = useState<{ value: T }>();
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    // `attempt` starts another try.
    useCallback(() => {
      let current = true;
      load().then(
        (value) => {
          if (current) setSaved({ value });
        },
        () => {
          if (current) setHasFailed(true);
        },
      );
      return () => {
        current = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, attempt]),
  );

  if (saved) return children(saved.value);
  if (!hasFailed) return null;
  return (
    <>
      <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
        {errorText}
      </Text>
      <Button
        label="Try again"
        onPress={() => {
          setHasFailed(false);
          setAttempt(attempt + 1);
        }}
      />
    </>
  );
}
