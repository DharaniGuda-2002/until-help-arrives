import { useRouter } from 'expo-router';
import List from 'lucide-react-native/icons/list';
import Mic from 'lucide-react-native/icons/mic';
import Music from 'lucide-react-native/icons/music';
import Pencil from 'lucide-react-native/icons/pencil';
import { Text } from 'react-native';

import { LinkRow } from '@/components/LinkRow';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { SituationRow, StormOutageRow } from '@/modules/emergency/SituationRow';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export default function Emergency() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen kind="emergency" title="What’s happening?" subtitle="Choose the easiest way to tell us.">
      <DangerNotice />
      <LinkRow
        title="Speak it"
        description="Describe what you see or need in your own words."
        icon={Mic}
        onPress={() => router.push('/emergency/voice')}
      />
      <LinkRow
        title="Type it"
        description="Write a few words. You can edit before continuing."
        icon={Pencil}
        onPress={() => router.push('/emergency/describe')}
      />
      <Text accessibilityRole="header" style={[typography.label, { color: colors.textMuted }]}>
        OR CHOOSE A SITUATION
      </Text>
      <SituationRow id="kitchen_fire" />
      <SituationRow id="extreme_heat" />
      <StormOutageRow />
      <LinkRow
        title="More situations"
        description="Carbon monoxide, medical, gas leak and other fires."
        icon={List}
        onPress={() => router.push('/emergency/category')}
      />
      <LinkRow
        title="Help sound"
        description="Play a loud message that asks people nearby for help."
        icon={Music}
        onPress={() => router.push('/emergency/help-sound')}
      />
    </Screen>
  );
}
