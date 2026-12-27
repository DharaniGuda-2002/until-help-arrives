import { useRouter } from 'expo-router';
import Heart from 'lucide-react-native/icons/heart';
import MapPin from 'lucide-react-native/icons/map-pin';
import Phone from 'lucide-react-native/icons/phone';
import Route from 'lucide-react-native/icons/route';

import { Button } from '@/components/Button';
import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { loadPlan, planSections, sectionSummary } from '@/modules/prepare/plan';
import { SavedDetails } from '@/modules/prepare/SavedDetails';

const icons = { contacts: Phone, places: MapPin, evacuation: Route, dependents: Heart };

export default function Plan() {
  const router = useRouter();
  return (
    <Screen
      kind="stack"
      title="Your emergency plan"
      subtitle="Keep these details somewhere everyone can find them."
    >
      <SavedDetails load={loadPlan} errorText="Your saved plan could not be opened.">
        {(plan) => (
          <>
            {planSections.map(({ id, title, description }) => (
              <LinkRow
                key={id}
                title={title}
                description={sectionSummary(id, plan) ?? description}
                icon={icons[id]}
                onPress={() =>
                  router.push({ pathname: '/prepare/plan/[section]', params: { section: id } })
                }
              />
            ))}
            <NoticeCard
              tone="information"
              title="Keep a copy"
              text="Print your plan so it is available when your phone battery is low."
            />
            <Button
              label="Preview printable plan"
              variant="secondary"
              onPress={() => router.push('/prepare/plan/print')}
            />
          </>
        )}
      </SavedDetails>
    </Screen>
  );
}
