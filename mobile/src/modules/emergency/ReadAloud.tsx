import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { readAloud } from '@/modules/voice/reader.service';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

/** Pass only text that the screen also shows. */
export function ReadAloud({ lines }: { lines: readonly string[] }) {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'idle' | 'reading' | 'failed'>('idle');
  const cancel = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    setStatus('idle');
  }, []);

  // Stops when the user leaves the screen.
  useFocusEffect(useCallback(() => stop, [stop]));

  function start() {
    setStatus('reading');
    cancel.current = readAloud(lines, (hasFailed) => setStatus(hasFailed ? 'failed' : 'idle'));
  }

  const isReading = status === 'reading';
  return (
    <View style={styles.section}>
      <Button
        label={isReading ? 'Stop reading' : 'Read aloud'}
        variant="secondary"
        onPress={isReading ? stop : start}
      />
      {isReading && (
        <Text style={[typography.small, { color: colors.textMuted }]}>
          No sound? Turn up the volume and check silent mode.
        </Text>
      )}
      {status === 'failed' && (
        <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
          This could not be read aloud. Read it on the screen instead.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.xs } });
