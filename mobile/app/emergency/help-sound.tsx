import { useFocusEffect } from 'expo-router';
import Music from 'lucide-react-native/icons/music';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { playHelpSound } from '@/modules/voice/audio.service';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

export default function HelpSound() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'idle' | 'playing' | 'failed'>('idle');
  const stopSound = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    stopSound.current?.();
    stopSound.current = null;
    setStatus('idle');
  }, []);

  // Stops when the user leaves the screen.
  useFocusEffect(useCallback(() => stop, [stop]));

  function play() {
    setStatus('playing');
    stopSound.current = playHelpSound((hasFailed) => setStatus(hasFailed ? 'failed' : 'idle'));
  }

  const isPlaying = status === 'playing';
  return (
    <Screen
      kind="emergency"
      title="Help sound"
      subtitle="A local recording can ask people nearby to assist."
    >
      <DangerNotice />
      <View style={[styles.icon, { backgroundColor: colors.primarySurface }]}>
        <Music size={36} color={colors.primary} />
      </View>
      <View style={[styles.message, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.textPrimary }]}>
          “Help! Please come here and call 911!”
        </Text>
        <Text style={[typography.small, { color: colors.textSecondary }]}>
          Repeats until you stop it. Works offline.
        </Text>
      </View>
      <Button
        label={isPlaying ? 'Stop help sound' : 'Play help sound'}
        variant="emergency"
        onPress={isPlaying ? stop : play}
      />
      {isPlaying && (
        <Text style={[typography.body, { color: colors.textPrimary }]}>
          Turn the volume all the way up. Stay on this screen to keep the sound on.
        </Text>
      )}
      {status === 'failed' && (
        <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
          The sound could not be played. Try again.
        </Text>
      )}
      <NoticeCard
        tone="warning"
        title="Important limitation"
        text="This does not call 911, dispatch responders or guarantee someone will hear you. Call 911 yourself when you can."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 96,
    height: 96,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  message: { padding: spacing.md, gap: spacing.xs, borderWidth: 1, borderRadius: radii.card },
});
