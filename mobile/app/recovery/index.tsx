import { useRouter } from 'expo-router';
import ListChecks from 'lucide-react-native/icons/list-checks';
import { Text } from 'react-native';

import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { recoveryNeeds } from '@/modules/recovery/needs';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

export default function Recovery() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen
      kind="stack"
      title="Support after the emergency."
      subtitle="Find practical next steps as you recover."
    >
      <NoticeCard
        tone="warning"
        title="Still in danger?"
        text="Use Get Help Now first. Come back here when you are safe."
      />
      <NoticeCard
        tone="primary"
        title="One step at a time"
        text="Start with immediate needs, then work through longer-term support."
      />
      {recoveryNeeds.map(({ id, title, description, icon }) => (
        <LinkRow
          key={id}
          title={title}
          description={description}
          icon={icon}
          onPress={() => router.push({ pathname: '/recovery/[need]', params: { need: id } })}
        />
      ))}
      <LinkRow
        title="Your recovery checklist"
        description="Keep track of your own tasks."
        icon={ListChecks}
        onPress={() => router.push('/recovery/checklist')}
      />
      <Text style={[typography.small, { color: colors.textMuted }]}>
        Eligibility and availability must be confirmed with each provider.
      </Text>
    </Screen>
  );
}
