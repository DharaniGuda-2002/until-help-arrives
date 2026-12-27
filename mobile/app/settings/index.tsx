import { useRouter } from 'expo-router';
import Contrast from 'lucide-react-native/icons/contrast';
import Download from 'lucide-react-native/icons/download';
import Info from 'lucide-react-native/icons/info';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import ShieldCheck from 'lucide-react-native/icons/shield-check';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';

export default function SettingsScreen() {
  const router = useRouter();
  return (
    <Screen
      kind="stack"
      title="Make the app work for you."
      subtitle="Choose your display and review saved guidance."
    >
      <LinkRow
        title="Appearance"
        description="System default · Light · Dark"
        icon={Contrast}
        onPress={() => router.push('/settings/appearance')}
      />
      <LinkRow
        title="Offline emergency guides"
        description="Saved guides and last update time."
        icon={Download}
        onPress={() => router.push('/settings/guides')}
      />
      <LinkRow
        title="Location preferences"
        description="Choose a city or manage access."
        icon={LocateFixed}
        onPress={() => router.push('/settings/location')}
      />
      <LinkRow
        title="Privacy and data"
        description="What stays on this device."
        icon={ShieldCheck}
        onPress={() => router.push('/settings/privacy')}
      />
      <LinkRow
        title="Sources and safety"
        description="Guidance sources and update dates."
        icon={Info}
        onPress={() => router.push('/settings/sources')}
      />
      <NoticeCard
        tone="information"
        title="Offline status"
        text="Saved content works without internet. Current alerts and facility availability may be out of date while offline."
      />
    </Screen>
  );
}
