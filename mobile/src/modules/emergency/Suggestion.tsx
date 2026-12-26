import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

import type { Interpretation } from './api.client';
import { SituationRow } from './SituationRow';

interface SuggestionProps {
  /** Undefined while waiting, null when there was no usable reply. */
  result: Interpretation | null | undefined;
  escalated: boolean;
  /** Set only when the app may ask for more words. */
  onAddDetails?: () => void;
}

/**
 * All wording is fixed here, never written by Claude. With one suggestion or none the height stays
 * the same, so a late reply does not move the list below.
 */
export function Suggestion({ result, escalated, onAddDetails }: SuggestionProps) {
  const { colors } = useTheme();
  const scenarioIds = result?.scenarioIds ?? [];
  const canAsk = result?.isUnclear && scenarioIds.length === 0 && onAddDetails;
  const heading = [typography.label, { color: colors.textPrimary }];
  let title = 'Suggested from your words';
  if (scenarioIds.length > 1) title = 'Which fits best?';
  if (canAsk) title = 'No clear match yet';
  return (
    <View testID="suggestion" accessibilityLiveRegion="polite" style={styles.group}>
      <Text style={heading}>{title}</Text>
      {scenarioIds.map((id) => (
        <SituationRow key={id} id={id} escalated={escalated} />
      ))}
      {scenarioIds.length === 0 && (
        <View style={styles.slot}>
          {canAsk ? (
            <Button
              label="Add what you see, hear or smell"
              variant="secondary"
              onPress={onAddDetails}
            />
          ) : (
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {result === undefined ? 'Looking for a match…' : 'No match found. Choose below.'}
            </Text>
          )}
        </View>
      )}
      <Text style={heading}>All situations</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.xs },
  slot: { minHeight: 64, justifyContent: 'center' },
});
