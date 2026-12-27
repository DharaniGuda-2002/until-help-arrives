import { useRouter } from 'expo-router';
import HeartHandshake from 'lucide-react-native/icons/heart-handshake';
import House from 'lucide-react-native/icons/house';
import MapPin from 'lucide-react-native/icons/map-pin';
import { StyleSheet, Text, View } from 'react-native';

import { GetHelpNowButton } from '@/components/GetHelpNowButton';
import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { hasServer } from '@/modules/emergency/api.client';
import { useGuideStatus } from '@/modules/knowledge/guides';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

function updateText(checkedAt: string | null): string {
  if (!checkedAt) return 'Not checked for updates yet';
  const date = new Date(checkedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `Last checked for updates: ${date}`;
}

export default function Home() {
  const router = useRouter();
  const { colors } = useTheme();
  const { count, checkedAt } = useGuideStatus();
  return (
    <Screen
      kind="tab"
      title="A little more prepared."
      subtitle="Until Help Arrives · Local guidance for Raleigh–Durham."
    >
      <View style={styles.status}>
        {count > 0 ? (
          <StatusChip label={`Offline guides saved: ${count}`} tone="success" />
        ) : (
          <StatusChip label="Offline guide not available yet" tone="warning" />
        )}
        {hasServer() && checkedAt !== undefined && (
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {updateText(checkedAt)}
          </Text>
        )}
      </View>
      <NoticeCard
        tone="emergency"
        title="Get clear next steps"
        text="Choose your situation to see how to get help."
      >
        <GetHelpNowButton />
      </NoticeCard>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={[typography.caption, { color: colors.textMuted }]}>
          QUICK ACCESS
        </Text>
        <LinkRow
          title="Prepare your home"
          description="Build a simple household plan."
          icon={House}
          onPress={() => router.navigate('/prepare')}
        />
        <LinkRow
          title="Find nearby help"
          description="Explore support and emergency resources."
          icon={MapPin}
          onPress={() => router.navigate('/map')}
        />
        <LinkRow
          title="Recover after an emergency"
          description="Find practical next steps."
          icon={HeartHandshake}
          onPress={() => router.push('/recovery')}
        />
      </View>
      <NoticeCard
        tone="information"
        title="Around your area"
        text="Local notices are not available in this version. Check official sources for current alerts."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { gap: spacing.xs },
  section: { gap: spacing.sm },
});
