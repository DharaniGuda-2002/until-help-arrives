import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/Button';
import { CheckRow } from '@/components/CheckRow';
import { NoticeCard } from '@/components/NoticeCard';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrivacyNotice } from '@/modules/prepare/PrivacyNotice';
import { SavedDetails } from '@/modules/prepare/SavedDetails';
import {
  addTask,
  loadTasks,
  removeDoneTasks,
  setTaskDone,
  type RecoveryTask,
} from '@/modules/recovery/tasks';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';

function Checklist({ saved }: { saved: RecoveryTask[] }) {
  const { colors } = useTheme();
  const [tasks, setTasks] = useState(saved);
  const [newTitle, setNewTitle] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  const doneCount = tasks.filter(({ isDone }) => isDone).length;

  /** Shows only what was really saved. Returns whether it worked. */
  const save = async (change: () => Promise<void>): Promise<boolean> => {
    setHasFailed(false);
    try {
      await change();
      setTasks(await loadTasks());
      return true;
    } catch {
      setHasFailed(true);
      return false;
    }
  };

  const add = async () => {
    const title = newTitle.trim();
    if (title && (await save(() => addTask(title)))) setNewTitle('');
  };

  return (
    <>
      {tasks.length === 0 ? (
        <NoticeCard tone="primary" title="No tasks yet" text="Add the first thing you need to do." />
      ) : (
        <NoticeCard
          tone="primary"
          title="Your progress"
          text={`${doneCount} of ${tasks.length} tasks done.`}
        />
      )}
      {tasks.map(({ id, title, isDone }) => (
        <CheckRow
          key={id}
          label={title}
          isChecked={isDone}
          onChange={(next) => void save(() => setTaskDone(id, next))}
        />
      ))}
      <TextField label="New task" value={newTitle} onChangeText={setNewTitle} />
      <Button label="Add task" onPress={() => void add()} />
      {hasFailed && (
        <Text accessibilityRole="alert" style={[typography.label, { color: colors.emergency }]}>
          That change could not be saved. Try again.
        </Text>
      )}
      {doneCount > 0 && (
        <Button
          label="Remove done tasks"
          variant="secondary"
          onPress={() => void save(removeDoneTasks)}
        />
      )}
      <PrivacyNotice />
    </>
  );
}

export default function RecoveryChecklist() {
  return (
    <Screen
      kind="stack"
      title="Your recovery checklist"
      subtitle="Write down what you need to do, and check it off."
    >
      <SavedDetails load={loadTasks} errorText="Your saved checklist could not be opened.">
        {(saved) => <Checklist saved={saved} />}
      </SavedDetails>
    </Screen>
  );
}
