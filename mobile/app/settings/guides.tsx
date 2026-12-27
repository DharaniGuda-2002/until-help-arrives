import { Text } from 'react-native';

import { DetailCard } from '@/components/DetailCard';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { hasServer } from '@/modules/emergency/api.client';
import { formatDate } from '@/modules/knowledge/dates';
import { updateText, useGuideStatus } from '@/modules/knowledge/guides';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export default function SavedGuides() {
  const { colors } = useTheme();
  const { playbooks, checkedAt } = useGuideStatus();
  return (
    <Screen
      kind="stack"
      title="Offline emergency guides"
      subtitle="These guides are saved on this phone and work without internet."
    >
      {playbooks?.length === 0 && (
        <NoticeCard
          tone="information"
          title="No saved guides yet"
          text="This app has no reviewed guides yet. Get Help Now still shows official sources."
        />
      )}
      {playbooks?.map(({ scenarioId, title, reviewedAt }) => (
        <DetailCard key={scenarioId} title={title} text={`Reviewed ${formatDate(reviewedAt)}`} />
      ))}
      {checkedAt !== undefined && (
        <Text style={[typography.small, { color: colors.textMuted }]}>
          {hasServer() ? updateText(checkedAt) : 'This version does not check for new guides.'}
        </Text>
      )}
    </Screen>
  );
}
