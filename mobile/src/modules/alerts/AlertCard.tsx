import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { StatusChip } from '@/components/StatusChip';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

import { formatTime, joinLines, type WeatherAlert } from './alerts';

export function AlertCard({ alert }: { alert: WeatherAlert }) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const { event, severity, area, sender, sentAt, startsAt, endsAt, description, instruction } = alert;
  const small = [typography.small, { color: colors.textSecondary }];
  const body = [typography.body, { color: colors.textPrimary }];
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[typography.heading, { color: colors.textPrimary }]}>
        {event}
      </Text>
      <StatusChip label={`Severity: ${severity}`} tone="warning" />
      <Text style={small}>{area}</Text>
      <Text style={small}>{`From ${formatTime(startsAt)}\nUntil ${formatTime(endsAt)}`}</Text>
      {instruction && (
        <>
          <Text style={[typography.label, { color: colors.textPrimary }]}>
            Official instructions
          </Text>
          <Text selectable style={body}>
            {joinLines(instruction)}
          </Text>
        </>
      )}
      <Text style={small}>{`${sender} · sent ${formatTime(sentAt)}`}</Text>
      {description && isOpen && (
        <Text selectable style={body}>
          {joinLines(description)}
        </Text>
      )}
      {description && (
        <Button
          label={`${isOpen ? 'Hide' : 'Show'} full alert: ${event}`}
          variant="secondary"
          onPress={() => setIsOpen(!isOpen)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xs, borderWidth: 1, borderRadius: radii.card },
});
