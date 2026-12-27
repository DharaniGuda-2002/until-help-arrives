import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

import { findPosition, usePosition, type LocationProblem } from './location.service';

const problemText: Record<LocationProblem, string> = {
  denied:
    'Location is not allowed. You can choose Raleigh or Durham above, or allow location in your phone’s settings.',
  failed: 'The app could not find your location. You can choose Raleigh or Durham above.',
};

export function LocationButton() {
  const { colors } = useTheme();
  const position = usePosition();
  const [isFinding, setIsFinding] = useState(false);
  const [problem, setProblem] = useState<LocationProblem | null>(null);

  const find = async () => {
    if (isFinding) return;
    setIsFinding(true);
    setProblem(null);
    setProblem(await findPosition());
    setIsFinding(false);
  };

  return (
    <View style={styles.container}>
      <Button
        label={isFinding ? 'Finding your location…' : 'Use my location'}
        variant="secondary"
        onPress={() => void find()}
      />
      {problem ? (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          {problemText[problem]}
        </Text>
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.small, { color: colors.textMuted }]}
        >
          {position
            ? 'The lists show the nearest places first. Distances are in a straight line from where you were when you tapped.'
            : 'Your location is used once to sort the lists. It is not saved or sent.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ container: { gap: spacing.xs } });
