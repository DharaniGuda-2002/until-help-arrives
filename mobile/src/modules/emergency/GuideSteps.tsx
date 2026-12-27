import { StyleSheet, Text, View } from 'react-native';

import type { Guide } from '@/modules/knowledge/playbook.repository';
import type { PlaybookStep } from '@/modules/knowledge/release';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

import { OfficialSources } from './OfficialSources';

function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** What "Read aloud" says for this guide. */
export function guideLines({ playbook, sources }: Guide): string[] {
  return [
    ...playbook.steps.map(({ order, instruction }) => `Step ${order}. ${instruction}`),
    ...playbook.avoid.map(({ instruction }) => `Avoid. ${instruction}`),
    `Sources: ${sources.map(({ organization }) => organization).join(', ')}`,
    `Saved information, last verified ${formatDate(playbook.reviewedAt)}`,
  ];
}

export function GuideSteps({ guide: { playbook, sources } }: { guide: Guide }) {
  const { colors } = useTheme();
  const sourceNames = (step: PlaybookStep) =>
    sources
      .filter(({ id }) => step.sourceIds.includes(id))
      .map(({ organization }) => organization)
      .join(', ');

  return (
    <>
      <View style={styles.list}>
        <Text accessibilityRole="header" style={[typography.label, { color: colors.textPrimary }]}>
          WHAT TO DO
        </Text>
        {playbook.steps.map((step) => (
          <View
            key={step.id}
            accessible
            accessibilityLabel={`Step ${step.order}. ${step.instruction}. Source: ${sourceNames(step)}`}
            style={styles.step}
          >
            <View style={[styles.number, { backgroundColor: colors.primarySurface }]}>
              <Text style={[typography.label, { color: colors.primary }]}>{step.order}</Text>
            </View>
            <View style={styles.text}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {step.instruction}
              </Text>
              <Text style={[typography.small, { color: colors.textMuted }]}>
                {`Source: ${sourceNames(step)}`}
              </Text>
            </View>
          </View>
        ))}
      </View>
      {playbook.avoid.length > 0 && (
        <View style={[styles.avoid, { backgroundColor: colors.warningSurface }]}>
          <Text
            accessibilityRole="header"
            style={[typography.heading, { color: colors.onWarningSurface }]}
          >
            Avoid
          </Text>
          {playbook.avoid.map((item) => (
            <View
              key={item.id}
              accessible
              accessibilityLabel={`Avoid. ${item.instruction}. Source: ${sourceNames(item)}`}
            >
              <Text style={[typography.body, { color: colors.onWarningSurface }]}>
                {item.instruction}
              </Text>
              <Text style={[typography.small, { color: colors.onWarningSurface }]}>
                {`Source: ${sourceNames(item)}`}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Text style={[typography.small, { color: colors.textMuted }]}>
        {`Saved information — last verified ${formatDate(playbook.reviewedAt)}`}
      </Text>
      <OfficialSources
        sources={sources.map(({ organization, url }) => ({ name: organization, url }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.sm },
  number: {
    minWidth: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  text: { flex: 1, gap: spacing.xxs },
  avoid: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.notice },
});
