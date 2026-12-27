import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { NodeDatabase } from '@/test/node-sqlite';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});
afterEach(() => jest.restoreAllMocks());

const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {});
};
const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await act(async () => {});
};
const pick = (role: 'radio' | 'checkbox', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));
const save = () => press('Save household profile');
const reopen = async () => {
  await screen.unmount();
  await open('/prepare/profile');
};

describe('Prepare', () => {
  it('starts with no steps done and opens the profile', async () => {
    await open('/prepare');
    expect(screen.getByText('Getting started · 0 of 4 steps complete.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('link', { name: /^Household profile/ }));
    expect(screen).toHavePathname('/prepare/profile');
  });

  it('counts the profile once it is saved', async () => {
    await open('/prepare');
    await fireEvent.press(screen.getByRole('link', { name: /^Household profile/ }));
    await act(async () => {});
    await pick('checkbox', 'Dog');
    await save();
    await press('Back');
    expect(screen.getByText('1 of 4 steps complete.')).toBeTruthy();
  });

  it('says so when saved details cannot be opened', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('disk full'));
    await open('/prepare');
    expect(screen.getByText('Your saved details could not be opened.')).toBeTruthy();
  });
});

describe('household profile', () => {
  it('starts empty, without guessing anything', async () => {
    await open('/prepare/profile');
    expect(screen.getByRole('radio', { name: 'Not set', checked: true })).toBeTruthy();
    expect(screen.getByLabelText('Number of people: not set')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    expect(screen.getByText(/stays on this phone/)).toBeTruthy();
  });

  it('keeps every detail after a restart', async () => {
    await open('/prepare/profile');
    await pick('radio', 'Durham County');
    await press('Add a person');
    await press('Add a person');
    await press('Add a person');
    await press('Remove a person');
    await pick('checkbox', 'Cat');
    await pick('checkbox', 'Other pet');
    await fireEvent.changeText(screen.getByLabelText('Access or communication needs'), 'TEST NOTE');
    await save();
    expect(screen.getByText('Saved on this phone.')).toBeTruthy();

    await reopen();
    expect(screen.getByRole('radio', { name: 'Durham County', checked: true })).toBeTruthy();
    expect(screen.getByLabelText('Number of people: 2')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Dog', checked: false })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Cat', checked: true })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Other pet', checked: true })).toBeTruthy();
    expect(screen.getByDisplayValue('TEST NOTE')).toBeTruthy();
  });

  it('keeps nothing when the user clears everything', async () => {
    await open('/prepare/profile');
    await press('Add a person');
    await save();
    await press('Remove a person');
    await fireEvent.changeText(screen.getByLabelText('Access or communication needs'), '  ');
    await save();
    expect(screen.getByText('Your saved details were removed.')).toBeTruthy();
    expect(await db.getAllAsync('SELECT * FROM household_profile')).toEqual([]);
  });

  it('stops saying it is saved after a change', async () => {
    await open('/prepare/profile');
    await pick('checkbox', 'Dog');
    await save();
    await pick('checkbox', 'Cat');
    expect(screen.queryByText('Saved on this phone.')).toBeNull();
  });

  it('says so when saving fails, and keeps what was entered', async () => {
    await open('/prepare/profile');
    await pick('checkbox', 'Dog');
    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
    await save();
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/i);
    expect(screen.getByRole('checkbox', { name: 'Dog', checked: true })).toBeTruthy();
  });

  it('does not offer an empty form over details it could not read', async () => {
    const storage = jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('busy'));
    await open('/prepare/profile');
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be opened/);
    expect(screen.queryByRole('button', { name: 'Save household profile' })).toBeNull();
    storage.mockRestore();
    await press('Try again');
    expect(screen.getByRole('button', { name: 'Save household profile' })).toBeTruthy();
  });

  it('never sends the profile', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
    const fetch = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await open('/prepare/profile');
    await fireEvent.changeText(screen.getByLabelText('Access or communication needs'), 'SECRET');
    await save();
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(JSON.stringify(fetch.mock.calls)).not.toContain('SECRET');
  });
});
