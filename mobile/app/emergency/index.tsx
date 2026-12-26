import { useRouter } from 'expo-router';
import List from 'lucide-react-native/icons/list';

import { LinkRow } from '@/components/LinkRow';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { SituationRow, StormOutageRow } from '@/modules/emergency/SituationRow';

// Voice and text input join this screen in their own workflows.
export default function Emergency() {
  const router = useRouter();
  return (
    <Screen kind="emergency" title="What’s happening?" subtitle="Choose the closest situation.">
      <DangerNotice />
      <SituationRow id="kitchen_fire" />
      <SituationRow id="extreme_heat" />
      <StormOutageRow />
      <LinkRow
        title="More situations"
        description="Carbon monoxide, medical, gas leak and other fires."
        icon={List}
        onPress={() => router.push('/emergency/category')}
      />
    </Screen>
  );
}
