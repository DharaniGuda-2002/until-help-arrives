import { useFocusEffect, useRouter } from 'expo-router';
import Mic from 'lucide-react-native/icons/mic';
import Pencil from 'lucide-react-native/icons/pencil';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { LinkRow } from '@/components/LinkRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { useEmergency } from '@/modules/emergency/EmergencyProvider';
import {
  startListening,
  type VoiceProblem,
  type VoiceSession,
} from '@/modules/voice/speech.service';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

const problemText: Record<VoiceProblem, string> = {
  unavailable: 'Voice is not available on this phone. Type instead.',
  denied: 'Microphone access is off. Turn it on in your phone’s settings, or type instead.',
  silent: 'We did not hear any words. Try again, or type instead.',
  failed: 'Voice is not working right now. Try again, or type instead.',
};

const statusText = {
  idle: 'Tap to start listening',
  starting: 'Getting ready…',
  listening: 'Listening…',
  finishing: 'Finishing…',
};

export default function Voice() {
  const router = useRouter();
  const { colors } = useTheme();
  const { checkWords, setTranscript } = useEmergency();
  const [status, setStatus] = useState<keyof typeof statusText>('idle');
  const [words, setWords] = useState('');
  const [problem, setProblem] = useState<VoiceProblem | null>(null);
  const session = useRef<VoiceSession | null>(null);

  // The microphone must never stay on after the user leaves this screen.
  useFocusEffect(
    useCallback(
      () => () => {
        session.current?.cancel();
        session.current = null;
        setStatus('idle');
        setWords('');
      },
      [],
    ),
  );

  function start() {
    setProblem(null);
    setWords('');
    setStatus('starting');
    session.current = startListening({
      onListening: () => setStatus('listening'),
      onWords: (text) => {
        setWords(text);
        checkWords(text);
      },
      onEnd: (text, reason) => {
        session.current = null;
        setStatus('idle');
        setProblem(reason);
        if (reason) return;
        setTranscript(text);
        router.push('/emergency/transcript');
      },
    });
  }

  function toggle() {
    if (status === 'idle') return start();
    setStatus('finishing');
    session.current?.stop();
  }

  return (
    <Screen
      kind="emergency"
      title="Talk it through."
      subtitle="Tap once to start. Review the transcript before continuing."
    >
      <DangerNotice />
      {/* The button below does the same and is the one screen readers use. */}
      <Pressable
        accessible={false}
        onPress={toggle}
        style={[styles.panel, { backgroundColor: colors.primarySurface }]}
      >
        <View style={[styles.ring, { backgroundColor: colors.card }]}>
          <View
            style={[
              styles.disc,
              { backgroundColor: status === 'listening' ? colors.emergency : colors.primary },
            ]}
          >
            <Mic size={32} color={colors.onAction} />
          </View>
        </View>
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.heading, { color: colors.textPrimary }]}
        >
          {statusText[status]}
        </Text>
        {/* A fixed height keeps the button in place while words arrive. */}
        <Text
          numberOfLines={3}
          ellipsizeMode="head"
          style={[typography.body, styles.words, { color: colors.textSecondary }]}
        >
          {words || 'Speak naturally. No need to use exact terms.'}
        </Text>
      </Pressable>
      <Button label={status === 'idle' ? 'Start recording' : 'Stop recording'} onPress={toggle} />
      {problem && (
        <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
          {problemText[problem]}
        </Text>
      )}
      <LinkRow
        title="Prefer typing?"
        description="Switch to text at any time."
        icon={Pencil}
        onPress={() => router.push('/emergency/describe')}
      />
      <NoticeCard
        tone="information"
        title="Microphone privacy"
        text="The microphone starts only after you choose to speak. This app does not keep the audio. Your phone may send it to Apple or Google to turn it into words."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
    borderRadius: radii.card,
  },
  ring: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  disc: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  words: { minHeight: 3 * typography.body.lineHeight, textAlign: 'center' },
});
