import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { DangerNotice } from '@/modules/emergency/DangerNotice';
import { useEmergency } from '@/modules/emergency/EmergencyProvider';
import { Suggestion } from '@/modules/emergency/Suggestion';
import { SituationRow } from '@/modules/emergency/SituationRow';
import {
  canInterpret,
  interpretDescription,
  type Interpretation,
} from '@/modules/emergency/api.client';
import { situations } from '@/modules/emergency/situations';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const prompt = 'What happened? What can you see or feel?';

const privacyText = {
  offline: 'What you type stays on this phone and is not saved.',
  online:
    'When you continue, your words are sent to our server and to Claude, an AI service, to suggest a situation. Claude may keep them for up to 30 days. Leave out names and addresses. To send nothing, go back and choose a situation.',
};

/** Do not save, log or link the description. It leaves the phone only through interpret(). */
export default function Describe() {
  const { colors } = useTheme();
  const [step, setStep] = useState<'write' | 'question' | 'choose'>('write');
  const [description, setDescription] = useState('');
  const { escalated, escalate, checkWords, setDescription: putOnBrief } = useEmergency();
  const [isBlank, setIsBlank] = useState(false);
  const [result, setResult] = useState<Interpretation | null>();
  const [hasAsked, setHasAsked] = useState(false);
  const isListOpen = useRef(false);
  const lastSent = useRef('');

  function change(text: string) {
    setDescription(text);
    setIsBlank(false);
    checkWords(text);
  }

  // Never awaited: the danger question and the full list must not depend on the network.
  async function interpret(text: string) {
    if (!canInterpret() || text === lastSent.current) return;
    lastSent.current = text;
    setResult(undefined);
    const reply = await interpretDescription(text);
    // Reaches every emergency screen, including a guide that is already open.
    if (reply?.hasWarning) escalate();
    if (text !== lastSent.current) return;
    // Extra rows would move the list under the user's finger, so a late reply adds only one.
    setResult(
      reply && isListOpen.current
        ? { ...reply, scenarioIds: reply.scenarioIds.slice(0, 1) }
        : reply,
    );
    if (!reply) lastSent.current = '';
  }

  function openStep(next: typeof step) {
    isListOpen.current = next === 'choose';
    setStep(next);
  }

  // Asked once at most, and never when the user should be calling 911.
  function addDetails() {
    setHasAsked(true);
    openStep('write');
  }

  function submit() {
    if (!description.trim()) return setIsBlank(true);
    putOnBrief(description.trim());
    void interpret(description.trim());
    // The rules miss many real descriptions, so no match leads to a direct question.
    openStep(escalated ? 'choose' : 'question');
  }

  function answer(inDanger: boolean) {
    if (inDanger) escalate();
    openStep('choose');
  }

  return (
    <Screen
      kind="emergency"
      title="Tell us in your words."
      subtitle="A few details are enough to start."
    >
      <DangerNotice />
      {step === 'write' && (
        <>
          <TextField
            size="large"
            label={prompt}
            value={description}
            onChangeText={change}
            placeholder="Example: There is smoke coming from the kitchen. The pan is still on the stove."
          />
          {isBlank && (
            <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
              Write a few words, or go back and choose a situation.
            </Text>
          )}
          <NoticeCard
            tone="information"
            title="Privacy"
            text={canInterpret() ? privacyText.online : privacyText.offline}
          />
          <Button label="Continue" onPress={submit} />
        </>
      )}
      {step === 'question' && (
        <View style={styles.group}>
          <Text accessibilityRole="header" style={[typography.heading, { color: colors.textPrimary }]}>
            Is anyone hurt, trapped or in danger?
          </Text>
          <Button label="Yes" onPress={() => answer(true)} />
          <Button label="Not sure" onPress={() => answer(true)} />
          <Button label="No" onPress={() => answer(false)} />
        </View>
      )}
      {step === 'choose' && (
        <>
          <Text accessibilityRole="header" style={[typography.heading, { color: colors.textPrimary }]}>
            Choose the closest situation
          </Text>
          {canInterpret() && (
            <Suggestion
              result={result}
              onAddDetails={hasAsked || escalated ? undefined : addDetails}
            />
          )}
          {situations.map(({ id }) => (
            <SituationRow key={id} id={id} />
          ))}
        </>
      )}
      {step !== 'write' && (
        <Button label="Edit description" variant="secondary" onPress={() => openStep('write')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
});
