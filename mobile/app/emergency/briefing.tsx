import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { TextField } from '@/components/TextField';
import { briefFields, listUnknown } from '@/modules/emergency/briefing';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { useEmergency } from '@/modules/emergency/EmergencyProvider';
import { findSituation } from '@/modules/emergency/situations';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

function BriefRow({ id, label, value }: { id: string; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View
      testID={`brief-${id}`}
      accessible
      accessibilityLabel={`${label}. ${value}`}
      style={[styles.row, { borderColor: colors.border }]}
    >
      <Text style={[typography.caption, { color: colors.textMuted }]}>{label.toUpperCase()}</Text>
      <Text style={[typography.body, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

export default function Briefing() {
  const { scenarioId } = useLocalSearchParams<{ scenarioId?: string }>();
  const { colors } = useTheme();
  const { brief: entered, isBriefReviewed, editBrief, reviewBrief } = useEmergency();
  const [isEditing, setIsEditing] = useState(false);
  const situation = findSituation(scenarioId);
  // Until the user writes something, the situation they chose is what happened.
  const brief = { ...entered, whatHappened: entered.whatHappened ?? situation?.title };
  const unknown = listUnknown(brief);
  const isEmpty = briefFields.every(({ id }) => !brief[id]?.trim());

  return (
    <Screen
      kind="emergency"
      title="Your emergency brief"
      subtitle="Review every detail before showing or reading it."
    >
      <DangerNotice situationId={situation?.id} />
      {isEditing ? (
        <>
          {briefFields.map(({ id, label }) => (
            <TextField
              key={id}
              label={label}
              value={brief[id] ?? ''}
              onChangeText={(text) => editBrief({ [id]: text })}
            />
          ))}
          <NoticeCard
            tone="information"
            title="Privacy"
            text="What you add here stays on this phone. It is cleared when you leave Get Help Now."
          />
          <Button label="Done" onPress={() => setIsEditing(false)} />
        </>
      ) : (
        <>
          <StatusChip
            label={isBriefReviewed ? 'REVIEWED BY YOU' : 'REVIEW BEFORE SHARING'}
            tone={isBriefReviewed ? 'success' : 'warning'}
          />
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text
              accessibilityRole="header"
              style={[typography.label, styles.cardTitle, { color: colors.primary }]}
            >
              EMERGENCY BRIEF
            </Text>
            {briefFields.map((field) => (
              <BriefRow
                key={field.id}
                id={field.id}
                label={field.label}
                value={brief[field.id]?.trim() || field.unknown}
              />
            ))}
            {unknown && <BriefRow id="unknown" label="Unknown details" value={unknown} />}
          </View>
          <Button label="Edit details" variant="secondary" onPress={() => setIsEditing(true)} />
          {!isBriefReviewed && !isEmpty && (
            <Button label="I’ll show this to 911" onPress={() => reviewBrief(brief)} />
          )}
        </>
      )}
      <Text style={[typography.caption, { color: colors.emergency }]}>
        This card does not contact or notify emergency services.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: spacing.md, borderWidth: 1, borderRadius: radii.card },
  cardTitle: { paddingVertical: spacing.md },
  row: { paddingVertical: spacing.sm, gap: spacing.xxs, borderTopWidth: 1 },
});
