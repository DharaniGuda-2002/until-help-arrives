import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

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

const open = async (initialUrl = '/prepare/kit') => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {});
};
const tick = async (name: RegExp | string) => {
  await fireEvent.press(screen.getByRole('checkbox', { name }));
  await act(async () => {});
};

it('opens from Prepare with 12 unchecked essentials', async () => {
  await open('/prepare');
  await fireEvent.press(screen.getByRole('link', { name: /^Emergency kit/ }));
  await act(async () => {});
  expect(screen).toHavePathname('/prepare/kit');
  expect(screen.getAllByRole('checkbox', { checked: false })).toHaveLength(12);
  expect(screen.getByText('0 of 12 essentials checked.')).toBeTruthy();
});

it('keeps checked items after a restart, with the date', async () => {
  await open();
  await tick(/^Drinking water/);
  await tick(/^Radio/);
  await tick(/^Whistle/);
  await tick(/^Whistle/);
  await screen.unmount();
  await open();
  expect(screen.getByText(/^2 of 12 essentials checked\. Last changed \w+ \d+, \d{4}\.$/)).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: /^Drinking water/, checked: true })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: /^Whistle/, checked: false })).toBeTruthy();
});

it('counts as a step in Prepare only when everything is checked', async () => {
  await open();
  const names = screen
    .getAllByRole('checkbox')
    .map((box) => box.props.accessibilityLabel as string);
  for (const name of names.slice(1)) await tick(name);
  await screen.unmount();
  await open('/prepare');
  expect(screen.getByText('Getting started · 0 of 4 steps complete.')).toBeTruthy();
  await screen.unmount();
  await open();
  await tick(names[0]);
  await screen.unmount();
  await open('/prepare');
  expect(screen.getByText('1 of 4 steps complete.')).toBeTruthy();
});

it('unchecks an item that could not be saved, and says so', async () => {
  await open();
  jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
  await tick(/^Cash/);
  expect(screen.getByRole('checkbox', { name: /^Cash/, checked: false })).toBeTruthy();
  expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/);
});

it('does not show an empty checklist when saved items cannot be read', async () => {
  jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('busy'));
  await open();
  expect(screen.getByRole('alert')).toHaveTextContent(/could not be opened/);
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  jest.mocked(database.getDatabase).mockResolvedValue(db);
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  await act(async () => {});
  expect(screen.getAllByRole('checkbox')).toHaveLength(12);
});

it('links to the official list', async () => {
  const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await open();
  await fireEvent.press(screen.getByRole('link', { name: /^Ready\.gov/ }));
  expect(openUrl).toHaveBeenCalledWith('https://www.ready.gov/kit');
});
