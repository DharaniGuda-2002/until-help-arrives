import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { GuideSteps } from '@/modules/emergency/GuideSteps';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { escalateSituation } from '@/modules/emergency/safety.rules';
import { findSituation, officialSources } from '@/modules/emergency/situations';
import { useGuide } from '@/modules/knowledge/guides';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

function SafeFallback() {
  return (
    <>
      <NoticeCard
        tone="information"
        title="No approved guide yet"
        text="This app has no reviewed steps for this situation. Use the official sources below."
      />
      <OfficialSources sources={officialSources} />
    </>
  );
}

export default function GuideScreen() {
  const { scenarioId, escalated } = useLocalSearchParams<{
    scenarioId: string;
    escalated?: string;
  }>();
  const { colors } = useTheme();
  const situation = findSituation(scenarioId);
  const guide = useGuide(situation?.scenarioId ?? null);
  return (
    <Screen
      kind="emergency"
      title={situation?.title ?? 'Situation not recognized'}
      subtitle="Follow official emergency instructions."
    >
      <DangerNotice
        escalated={
          escalated === 'true' || (situation && escalateSituation(situation.id).escalated)
        }
      />
      {guide === undefined && (
        <Text style={[typography.body, { color: colors.textSecondary }]}>Opening saved guide…</Text>
      )}
      {guide === null && <SafeFallback />}
      {guide && <GuideSteps guide={guide} />}
    </Screen>
  );
}
