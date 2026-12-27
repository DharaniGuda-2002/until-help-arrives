import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { NodeDatabase } from '@/test/node-sqlite';
import { testRelease } from '@/test/release-fixture';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});
afterEach(() => jest.restoreAllMocks());

const settle = () => act(async () => {});
const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await settle();
};
const press = async (role: 'button' | 'link' | 'radio', name: string | RegExp) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await settle();
};
const answer = async (letter: string) => {
  await press('radio', new RegExp(`^${letter}\\.`));
  await press('button', 'Submit answer');
};
const session = '/prepare/practice/kitchen_fire';

it('says so when there are no approved questions', async () => {
  await open('/prepare');
  await press('link', /^Practice a scenario/);
  expect(screen).toHavePathname('/prepare/practice');
  expect(screen.getByText('Practice only')).toBeTruthy();
  expect(screen.getByText('No practice yet')).toBeTruthy();
  expect(screen.queryByRole('link', { name: /question/ })).toBeNull();
  await screen.unmount();
  await open(session);
  expect(screen.getByText('No practice yet')).toBeTruthy();
});

it('does not list a guide without questions', async () => {
  const release = testRelease();
  release.playbooks[0].practice = [];
  await installRelease(db, release);
  await open('/prepare/practice');
  expect(screen.getByText('No practice yet')).toBeTruthy();
});

describe('with approved questions', () => {
  beforeEach(() => installRelease(db, testRelease()));

  it('goes from the list through every question to the result', async () => {
    await open('/prepare/practice');
    await press('link', 'Kitchen fire. 2 questions');
    expect(screen).toHavePathname(session);
    expect(screen.getByText('TEST SITUATION ONE')).toBeTruthy();
    expect(screen.getByText('Practice only · Question 1 of 2')).toBeTruthy();

    await answer('B');
    expect(screen.getByText('Good safety choice.')).toBeTruthy();
    expect(screen.getByText('You chose: TEST OPTION B.')).toBeTruthy();
    expect(screen.getByText('The guide says')).toBeTruthy();
    expect(screen.getByText('TEST STEP TWO\nSource: Test Org One, Test Org Two')).toBeTruthy();
    expect(screen.getByText('Practice only · Question 1 of 2')).toBeTruthy();

    await press('button', 'Next question');
    expect(screen.getByText('TEST SITUATION TWO')).toBeTruthy();
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    await answer('B');
    expect(screen.getByText('The guide says something else.')).toBeTruthy();
    expect(screen.getByText('TEST OPTION C')).toBeTruthy();
    expect(screen.getByText('The guide says to avoid')).toBeTruthy();
    expect(screen.getByText('TEST AVOID\nSource: Test Org Two')).toBeTruthy();

    await press('button', 'See result');
    expect(screen.getByText('1 of 2 answers matched the guide.')).toBeTruthy();
    expect(screen.getByText('Practice only')).toBeTruthy();
    expect(screen.getByText(/not a certification/)).toBeTruthy();
    await press('button', 'Finish');
    expect(screen).toHavePathname('/prepare/practice');
  });

  it('asks for an answer first', async () => {
    await open(session);
    await press('button', 'Submit answer');
    expect(screen.getByRole('alert')).toHaveTextContent('Choose an answer first.');
    expect(screen.getByText('TEST SITUATION ONE')).toBeTruthy();
  });

  it('starts again from the first question with a new score', async () => {
    await open(session);
    await answer('A');
    await press('button', 'Next question');
    await answer('A');
    await press('button', 'See result');
    expect(screen.getByText('0 of 2 answers matched the guide.')).toBeTruthy();
    await press('button', 'Practice again');
    expect(screen.getByText('TEST SITUATION ONE')).toBeTruthy();
    await answer('B');
    await press('button', 'Next question');
    await answer('C');
    await press('button', 'See result');
    expect(screen.getByText('2 of 2 answers matched the guide.')).toBeTruthy();
  });

  it('counts as a Prepare step only once a scenario is finished', async () => {
    await open(session);
    await answer('A');
    await screen.unmount();
    await open('/prepare');
    expect(screen.getByText('Getting started · 0 of 4 steps complete.')).toBeTruthy();
    await screen.unmount();
    await open(session);
    await answer('A');
    await press('button', 'Next question');
    await answer('A');
    await press('button', 'See result');
    await screen.unmount();
    await open('/prepare');
    expect(screen.getByText('1 of 4 steps complete.')).toBeTruthy();
  });

  it('still shows the result when it cannot be saved', async () => {
    await open(session);
    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
    await answer('B');
    await press('button', 'Next question');
    await answer('C');
    await press('button', 'See result');
    expect(screen.getByText('2 of 2 answers matched the guide.')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/);
  });

  it('opens the real guide', async () => {
    await open(session);
    await answer('B');
    await press('button', 'Review the full guide');
    expect(screen).toHavePathname('/emergency/guide/kitchen_fire');
  });
});
