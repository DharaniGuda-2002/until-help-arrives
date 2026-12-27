import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { saveSetting, useSettings } from '@/modules/settings/settings';
import { AiConsent, retentionText } from './AiConsent';
import { DangerNotice } from './DangerNotice';
import { useEmergency } from './EmergencyProvider';
import { Suggestion } from './Suggestion';
import { SituationRow } from './SituationRow';
import {
  hasServer,
  interpretDescription,
  type InputMethod,
  type Interpretation,
} from './api.client';
import { situations } from './situations';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

const allowedText = `When you continue, your words are sent to our server and to Claude, an AI service made by Anthropic, to suggest a situation. ${retentionText} Leave out names and addresses. You can turn this off in Settings, Privacy and data.`;
const notAskedText =
  'Your words stay on this phone unless you allow the app to send them to Claude, an AI service. It asks you first.';

interface DescriptionFlowProps {
  inputMethod: InputMethod;
  title: string;
  subtitle: string;
  label: string;
  placeholder?: string;
  initialText?: string;
  submitLabel: string;
  /** Shown when the app has no server address, so nothing is sent. */
  privacyText: string;
  /** Extra controls under the submit button. */
  children?: ReactNode;
}

/** Do not save, log or link the description. It leaves the phone only through interpret(). */
export function DescriptionFlow({
  inputMethod,
  title,
  subtitle,
  label,
  placeholder,
  initialText = '',
  submitLabel,
  privacyText,
  children,
}: DescriptionFlowProps) {
  const { colors } = useTheme();
  const [step, setStep] = useState<'write' | 'question' | 'choose'>('write');
  const [description, setDescription] = useState(initialText);
  const { escalated, escalate, checkWords, setDescription: putOnBrief } = useEmergency();
  const [isBlank, setIsBlank] = useState(false);
  const [result, setResult] = useState<Interpretation | null>();
  const [hasAsked, setHasAsked] = useState(false);
  const [answered, setAnswered] = useState<'allowed' | 'declined'>();
  const { aiSharing } = useSettings();
  // The answer counts at once, also when it cannot be saved.
  const sharing = answered ?? aiSharing;
  const isListOpen = useRef(false);
  const lastSent = useRef('');

  function change(text: string) {
    setDescription(text);
    setIsBlank(false);
    checkWords(text);
  }

  // Never awaited: the danger question and the full list must not depend on the network.
  async function interpret(text: string) {
    if (!hasServer() || text === lastSent.current) return;
    lastSent.current = text;
    setResult(undefined);
    const reply = await interpretDescription(text, inputMethod);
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
    if (sharing === 'allowed') void interpret(description.trim());
    // The rules miss many real descriptions, so no match leads to a direct question.
    openStep(escalated ? 'choose' : 'question');
  }

  function answerSharing(next: 'allowed' | 'declined') {
    setAnswered(next);
    saveSetting('aiSharing', next).catch(() => {});
    if (next === 'allowed') void interpret(description.trim());
  }

  function answer(inDanger: boolean) {
    if (inDanger) escalate();
    openStep('choose');
  }

  let noticeText = privacyText;
  if (hasServer() && sharing === 'allowed') noticeText = allowedText;
  if (hasServer() && !sharing) noticeText = notAskedText;

  return (
    <Screen kind="emergency" title={title} subtitle={subtitle}>
      <DangerNotice />
      {step === 'write' && (
        <>
          <TextField
            size="large"
            label={label}
            value={description}
            onChangeText={change}
            placeholder={placeholder}
          />
          {isBlank && (
            <Text accessibilityRole="alert" style={[typography.body, { color: colors.emergency }]}>
              Write a few words, or go back and choose a situation.
            </Text>
          )}
          <NoticeCard
            tone="information"
            title="Privacy"
            text={noticeText}
          />
          <Button label={submitLabel} onPress={submit} />
          {children}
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
          {/* Not asked while the 911 instruction is showing. */}
          {hasServer() && !sharing && !escalated && <AiConsent onAnswer={answerSharing} />}
          {hasServer() && sharing === 'allowed' && (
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
