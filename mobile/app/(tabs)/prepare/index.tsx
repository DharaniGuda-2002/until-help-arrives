import { useFocusEffect, useRouter } from 'expo-router';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import Package from 'lucide-react-native/icons/package';
import Users from 'lucide-react-native/icons/users';
import { useCallback, useState } from 'react';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { isKitComplete, loadKit } from '@/modules/prepare/kit';
import { isPlanComplete, loadPlan } from '@/modules/prepare/plan';
import { loadProfile } from '@/modules/prepare/profile';
import { hasPracticed } from '@/modules/practice/practice';

const stepCount = 4;

async function countDone(): Promise<number> {
  const [profile, plan, kit, practiced] = await Promise.all([
    loadProfile(),
    loadPlan(),
    loadKit(),
    hasPracticed(),
  ]);
  return [profile !== null, isPlanComplete(plan), isKitComplete(kit), practiced].filter(Boolean)
    .length;
}

function readinessText(done: number | null | undefined): string {
  if (done === undefined) return 'Opening your saved details…';
  if (done === null) return 'Your saved details could not be opened.';
  return `${done === 0 ? 'Getting started · ' : ''}${done} of ${stepCount} steps complete.`;
}

export default function Prepare() {
  const router = useRouter();
  /** Undefined while loading, null if storage failed. */
  const [done, setDone] = useState<number | null>();

  useFocusEffect(
    useCallback(() => {
      let current = true;
      countDone()
        .catch(() => null)
        .then((value) => {
          if (current) setDone(value);
        });
      return () => {
        current = false;
      };
    }, []),
  );

  return (
    <Screen
      kind="tab"
      title="Make a plan before you need one."
      subtitle="Small steps now can make a hard day easier."
    >
      <NoticeCard tone="primary" title="Your readiness" text={readinessText(done)} />
      <LinkRow
        title="Household profile"
        description="People, pets and access needs."
        icon={Users}
        onPress={() => router.push('/prepare/profile')}
      />
      <LinkRow
        title="Emergency plan"
        description="Contacts, meeting points and evacuation notes."
        icon={ClipboardList}
        onPress={() => router.push('/prepare/plan')}
      />
      <LinkRow
        title="Emergency kit"
        description="A practical household checklist."
        icon={Package}
        onPress={() => router.push('/prepare/kit')}
      />
      <LinkRow
        title="Practice a scenario"
        description="A short simulation using reviewed guidance."
        icon={GraduationCap}
        onPress={() => router.push('/prepare/practice')}
      />
      <NoticeCard
        tone="information"
        title="Works offline"
        text="Your saved profile, plan and checklist stay available on this phone."
      />
    </Screen>
  );
}
