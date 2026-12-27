import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { findSituation } from '@/modules/emergency/situations';
import { useGuide } from '@/modules/knowledge/guides';
import type { Guide } from '@/modules/knowledge/playbook.repository';
import type { PracticeQuestion } from '@/modules/knowledge/release';
import { AnswerOption } from '@/modules/practice/AnswerOption';
import { countMatches, guidanceFor, savePractice } from '@/modules/practice/practice';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

interface QuestionProps {
  question: PracticeQuestion;
  progress: string;
  onSubmit: (choice: number) => void;
}

function Question({ question, progress, onSubmit }: QuestionProps) {
  const { colors } = useTheme();
  const [choice, setChoice] = useState<number>();
  const [isMissing, setIsMissing] = useState(false);
  return (
    <Screen kind="stack" title={question.situation} subtitle={question.question}>
      <StatusChip label={`Practice only · ${progress}`} tone="information" />
      <View accessibilityRole="radiogroup" accessibilityLabel="Answers" style={styles.options}>
        {question.options.map(({ title, description }, index) => (
          <AnswerOption
            key={title}
            letter={'ABCD'[index]}
            title={title}
            description={description}
            isChosen={choice === index + 1}
            onPress={() => {
              setChoice(index + 1);
              setIsMissing(false);
            }}
          />
        ))}
      </View>
      <NoticeCard
        tone="information"
        title="Choose one answer"
        text="Feedback comes from the approved guide."
      />
      {isMissing && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Choose an answer first.
        </Text>
      )}
      <Button
        label="Submit answer"
        onPress={() => (choice === undefined ? setIsMissing(true) : onSubmit(choice))}
      />
    </Screen>
  );
}

interface FeedbackProps {
  guide: Guide;
  question: PracticeQuestion;
  choice: number;
  progress: string;
  isLast: boolean;
  onNext: () => void;
}

function Feedback({ guide, question, choice, progress, isLast, onNext }: FeedbackProps) {
  const router = useRouter();
  const isMatch = choice === question.answer;
  const { isAvoid, instruction, sourceText } = guidanceFor(guide, question);
  return (
    <Screen
      kind="stack"
      title={isMatch ? 'Good safety choice.' : 'The guide says something else.'}
      subtitle={`You chose: ${question.options[choice - 1].title}.`}
    >
      <StatusChip label={`Practice only · ${progress}`} tone={isMatch ? 'success' : 'warning'} />
      {!isMatch && (
        <NoticeCard
          tone="warning"
          title="Answer that matches the guide"
          text={question.options[question.answer - 1].title}
        />
      )}
      <NoticeCard
        tone="primary"
        title={isAvoid ? 'The guide says to avoid' : 'The guide says'}
        text={`${instruction}\nSource: ${sourceText}`}
      />
      <NoticeCard
        tone="information"
        title="Practice disclaimer"
        text="This is not a certification or substitute for official training."
      />
      <Button label={isLast ? 'See result' : 'Next question'} onPress={onNext} />
      <Button
        label="Review the full guide"
        variant="secondary"
        onPress={() =>
          router.push({
            pathname: '/emergency/guide/[scenarioId]',
            params: { scenarioId: guide.playbook.scenarioId },
          })
        }
      />
    </Screen>
  );
}

interface ResultProps {
  matches: number;
  total: number;
  hasFailed: boolean;
  onRestart: () => void;
}

function Result({ matches, total, hasFailed, onRestart }: ResultProps) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen
      kind="stack"
      title="Practice finished"
      subtitle={`${matches} of ${total} answers matched the guide.`}
    >
      <StatusChip label="Practice only" tone="information" />
      <NoticeCard
        tone="information"
        title="Practice disclaimer"
        text="This is not a certification or substitute for official training."
      />
      {hasFailed && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          Your practice could not be saved, so Prepare may not count it.
        </Text>
      )}
      <Button label="Practice again" onPress={onRestart} />
      <Button
        label="Finish"
        variant="secondary"
        onPress={() => router.dismissTo('/prepare/practice')}
      />
    </Screen>
  );
}

function Session({ guide }: { guide: Guide }) {
  const questions = guide.playbook.practice;
  const [index, setIndex] = useState(0);
  /** The submitted option numbers, in question order. */
  const [choices, setChoices] = useState<number[]>([]);
  const [hasFailed, setHasFailed] = useState(false);
  const progress = `Question ${index + 1} of ${questions.length}`;

  const next = () => {
    setIndex(index + 1);
    if (index + 1 < questions.length) return;
    savePractice(guide.playbook.scenarioId).catch(() => setHasFailed(true));
  };
  const restart = () => {
    setIndex(0);
    setChoices([]);
    setHasFailed(false);
  };

  if (index === questions.length) {
    return (
      <Result
        matches={countMatches(questions, choices)}
        total={questions.length}
        hasFailed={hasFailed}
        onRestart={restart}
      />
    );
  }
  if (choices.length > index) {
    return (
      <Feedback
        guide={guide}
        question={questions[index]}
        choice={choices[index]}
        progress={progress}
        isLast={index + 1 === questions.length}
        onNext={next}
      />
    );
  }
  return (
    <Question
      key={index}
      question={questions[index]}
      progress={progress}
      onSubmit={(choice) => setChoices([...choices, choice])}
    />
  );
}

export default function Practice() {
  const { scenarioId } = useLocalSearchParams<{ scenarioId: string }>();
  const guide = useGuide(findSituation(scenarioId)?.scenarioId ?? null);
  if (guide === undefined) {
    return <Screen kind="stack" title="Practice" subtitle="Opening saved guide…" />;
  }
  if (!guide || guide.playbook.practice.length === 0) {
    return (
      <Screen
        kind="stack"
        title="No practice yet"
        subtitle="This situation has no approved practice questions."
      />
    );
  }
  return <Session guide={guide} />;
}

const styles = StyleSheet.create({ options: { gap: spacing.sm } });
