import { useRouter } from 'expo-router';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { findSituation } from '@/modules/emergency/situations';
import { usePracticeGuides } from '@/modules/practice/practice';

export default function PracticeList() {
  const router = useRouter();
  const guides = usePracticeGuides();
  return (
    <Screen
      kind="stack"
      title="Practice a scenario"
      subtitle="A short simulation using reviewed guidance."
    >
      <NoticeCard
        tone="warning"
        title="Practice only"
        text="This is a simulation, not live emergency guidance. In a real emergency, use Get Help Now and call 911 when appropriate."
      />
      {guides?.length === 0 && (
        <NoticeCard
          tone="information"
          title="No practice yet"
          text="Practice uses only approved guides. This app has no approved practice questions yet."
        />
      )}
      {guides?.map(({ playbook: { scenarioId, practice } }) => (
        <LinkRow
          key={scenarioId}
          title={findSituation(scenarioId)?.title ?? scenarioId}
          description={practice.length === 1 ? '1 question' : `${practice.length} questions`}
          icon={GraduationCap}
          onPress={() =>
            router.push({ pathname: '/prepare/practice/[scenarioId]', params: { scenarioId } })
          }
        />
      ))}
    </Screen>
  );
}
