import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { DangerNotice, escalatedTitle } from '@/modules/emergency/DangerNotice';
import { SituationRow } from '@/modules/emergency/SituationRow';
import { evaluateDescription } from '@/modules/emergency/safety.rules';
import { situations } from '@/modules/emergency/situations';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

const prompt = 'What happened? What can you see or feel?';

/** The description lives only in this screen's state. Do not save, log or link it. */
export default function Describe() {
  const { colors } = useTheme();
  const [step, setStep] = useState<'write' | 'question' | 'choose'>('write');
  const [description, setDescription] = useState('');
  const [escalated, setEscalated] = useState(false);
  const [isBlank, setIsBlank] = useState(false);
  const heading = [typography.label, { color: colors.textPrimary }];

  // Escalation is only ever raised here, even if the words are deleted later.
  function escalate() {
    if (escalated) return;
    setEscalated(true);
    AccessibilityInfo.announceForAccessibility(escalatedTitle);
  }

  function change(text: string) {
    setDescription(text);
    setIsBlank(false);
    if (evaluateDescription(text).escalated) escalate();
  }

  function submit() {
    if (!description.trim()) return setIsBlank(true);
    // The rules miss many real descriptions, so no match leads to a direct question.
    setStep(escalated ? 'choose' : 'question');
  }

  function answer(inDanger: boolean) {
    if (inDanger) escalate();
    setStep('choose');
  }

  return (
    <Screen
      kind="emergency"
      title="Tell us in your words."
      subtitle="A few details are enough to start."
    >
      <DangerNotice escalated={escalated} />
      {step === 'write' && (
        <>
          <Text style={heading}>{prompt.toUpperCase()}</Text>
          <TextInput
            accessibilityLabel={prompt}
            multiline
            value={description}
            onChangeText={change}
            placeholder="Example: There is smoke coming from the kitchen. The pan is still on the stove."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              typography.body,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          {isBlank && (
            <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
              Write a few words, or go back and choose a situation.
            </Text>
          )}
          <Button label="Continue" onPress={submit} />
          <NoticeCard
            tone="information"
            title="Privacy"
            text="What you type stays on this phone and is not saved."
          />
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
          {situations.map(({ id }) => (
            <SituationRow key={id} id={id} escalated={escalated} />
          ))}
        </>
      )}
      {step !== 'write' && (
        <Button label="Edit description" variant="secondary" onPress={() => setStep('write')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 152,
    padding: spacing.md,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderRadius: radii.card,
  },
  group: { gap: spacing.sm },
});
