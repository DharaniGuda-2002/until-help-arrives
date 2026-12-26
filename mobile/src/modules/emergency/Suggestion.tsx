import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

import { SituationRow } from './SituationRow';
import type { ScenarioId } from './situations';

interface SuggestionProps {
  /** Undefined while waiting, null when there is no match. */
  scenarioId: ScenarioId | null | undefined;
  escalated: boolean;
}

/** Keeps the same height in every state, so a late reply does not move the list below it. */
export function Suggestion({ scenarioId, escalated }: SuggestionProps) {
  const { colors } = useTheme();
  return (
    <View testID="suggestion" accessibilityLiveRegion="polite" style={styles.group}>
      <Text style={[typography.label, { color: colors.textPrimary }]}>
        Suggested from your words
      </Text>
      <View style={styles.slot}>
        {scenarioId ? (
          <SituationRow id={scenarioId} escalated={escalated} />
        ) : (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {scenarioId === undefined ? 'Looking for a match…' : 'No match found. Choose below.'}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  slot: { minHeight: 64, justifyContent: 'center' },
});
