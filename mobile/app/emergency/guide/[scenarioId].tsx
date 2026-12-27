import { useLocalSearchParams, useRouter } from 'expo-router';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import { Text } from 'react-native';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { hasServer } from '@/modules/emergency/api.client';
import { DangerNotice, useDangerText } from '@/modules/emergency/DangerNotice';
import { guideLines, GuideSteps } from '@/modules/emergency/GuideSteps';
import { OfficialSources } from '@/modules/emergency/OfficialSources';
import { ReadAloud } from '@/modules/emergency/ReadAloud';
import { findSituation, officialSources } from '@/modules/emergency/situations';
import { useGuide } from '@/modules/knowledge/guides';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

const weatherSituations = ['severe_storm', 'flooding'];

const fallback = {
  title: 'No approved guide yet',
  text: 'This app has no reviewed steps for this situation. Use the official sources below.',
};

function SafeFallback() {
  return (
    <>
      <NoticeCard tone="information" {...fallback} />
      <OfficialSources sources={officialSources} />
    </>
  );
}

export default function GuideScreen() {
  const { scenarioId } = useLocalSearchParams<{ scenarioId: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const situation = findSituation(scenarioId);
  const guide = useGuide(situation?.scenarioId ?? null);
  const danger = useDangerText(situation?.id);
  return (
    <Screen
      kind="emergency"
      title={situation?.title ?? 'Situation not recognized'}
      subtitle="Follow official emergency instructions."
    >
      <DangerNotice situationId={situation?.id} />
      {situation && weatherSituations.includes(situation.id) && hasServer() && (
        <LinkRow
          title="Weather alerts"
          description="National Weather Service alerts for your area. Needs internet."
          icon={CloudLightning}
          onPress={() => router.push('/alerts')}
        />
      )}
      {guide === undefined && (
        <Text style={[typography.body, { color: colors.textSecondary }]}>Opening saved guide…</Text>
      )}
      {guide !== undefined && (
        <ReadAloud
          lines={[
            danger.title,
            danger.text,
            ...(guide ? guideLines(guide) : [fallback.title, fallback.text]),
          ]}
        />
      )}
      {guide === null && <SafeFallback />}
      {guide && <GuideSteps guide={guide} />}
      <LinkRow
        title="Emergency brief"
        description="Facts to read to a dispatcher or show to responders."
        icon={ClipboardList}
        onPress={() => router.push({ pathname: '/emergency/briefing', params: { scenarioId } })}
      />
    </Screen>
  );
}
