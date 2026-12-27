import { DetailCard } from '@/components/DetailCard';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { hasServer } from '@/modules/emergency/api.client';
import { formatDate } from '@/modules/knowledge/dates';
import { useSavedGuides } from '@/modules/knowledge/guides';
import { organizationNames } from '@/modules/knowledge/release';

export default function SourcesAndSafety() {
  const guides = useSavedGuides();
  return (
    <Screen
      kind="stack"
      title="Sources and safety"
      subtitle="Where the guidance comes from, and what this app cannot do."
    >
      <NoticeCard
        tone="warning"
        title="This app does not call 911"
        text="It does not dispatch responders or contact emergency services. In an emergency, call 911 yourself."
      />
      <NoticeCard
        tone="information"
        title="How guides are made"
        text="The steps use the exact words of official sources. A person reviews each guide before it is published. No AI writes emergency steps."
      />
      {guides?.length === 0 && (
        <NoticeCard
          tone="information"
          title="No saved guides yet"
          text="This app has no reviewed guides yet. Get Help Now still shows official sources."
        />
      )}
      {guides?.map(({ playbook, sources }) => (
        <DetailCard
          key={playbook.scenarioId}
          title={playbook.title}
          text={`Sources: ${organizationNames(sources)}\nReviewed ${formatDate(playbook.reviewedAt)}`}
        />
      ))}
      {hasServer() && (
        <DetailCard
          title="Weather alerts"
          text="From the National Weather Service, shown word for word."
        />
      )}
    </Screen>
  );
}
