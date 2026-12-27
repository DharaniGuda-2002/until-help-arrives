import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { NodeDatabase } from '@/test/node-sqlite';

jest.mock('@/modules/knowledge/knowledge.sync', () => ({
  onSync: () => () => {},
  syncGuides: async () => {},
}));

const question = 'Allow sending your words to Claude?';
const danger = 'Is anyone hurt, trapped or in danger?';
const text = 'the lights went off on our street';
let db: NodeDatabase;
let sent: jest.SpyInstance;

beforeEach(async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
  sent = jest.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({ candidateScenarios: ['power_outage'], possibleWarningSignals: [], requiresClarification: false }),
  );
});
afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

const open = async (initialUrl = '/emergency/describe') => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {});
};
const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await act(async () => {});
};
const describeIt = async (words = text) => {
  await fireEvent.changeText(screen.getByLabelText(/^What happened/), words);
  await press('Continue');
};
const descriptions = () => sent.mock.calls.filter(([url]) => String(url).includes('interpret'));

it('sends nothing before the user allows it, and shows the full list meanwhile', async () => {
  await open();
  expect(screen.getByText(/unless you allow/)).toBeTruthy();
  await describeIt();
  expect(screen.getByText(danger)).toBeTruthy();
  expect(screen.queryByText(question)).toBeNull();
  await press('No');
  expect(screen.getByText(question)).toBeTruthy();
  expect(screen.getAllByRole('link')).toHaveLength(9);
  expect(descriptions()).toHaveLength(0);
});

it('names the service, what is sent and that it can be kept for longer', async () => {
  await open();
  await describeIt();
  await press('No');
  expect(screen.getByText(/Anthropic/)).toHaveTextContent(/our server.*30 days.*longer/);
});

it('sends the words once after "Allow", and does not ask again', async () => {
  await open();
  await describeIt();
  await press('No');
  await press('Allow');
  expect(descriptions()).toHaveLength(1);
  expect(screen.queryByText(question)).toBeNull();
  expect(screen.getByText('Suggested from your words')).toBeTruthy();
  await screen.unmount();
  await open();
  expect(screen.getByText(/your words are sent to our server and to Claude/)).toBeTruthy();
  await describeIt();
  expect(descriptions()).toHaveLength(2);
});

it('never sends or asks again after "Don’t allow"', async () => {
  await open();
  await describeIt();
  await press('No');
  await press('Don’t allow');
  expect(screen.queryByText(question)).toBeNull();
  expect(screen.getAllByRole('link')).toHaveLength(9);
  await screen.unmount();
  await open();
  expect(screen.getByText(/stays on this phone/)).toBeTruthy();
  await describeIt();
  await press('No');
  expect(screen.queryByText(question)).toBeNull();
  expect(descriptions()).toHaveLength(0);
});

it.each([
  ['the words show danger', async () => describeIt('The house is on fire')],
  ['the user answers "Yes"', async () => { await describeIt(); await press('Yes'); }],
])('does not ask when %s', async (_name, act) => {
  await open();
  await act();
  expect(screen.getByText('Call 911 yourself now.')).toBeTruthy();
  expect(screen.getAllByRole('link')).toHaveLength(9);
  expect(screen.queryByText(question)).toBeNull();
  expect(descriptions()).toHaveLength(0);
});

it('follows the answer even when it cannot be saved, and asks again next time', async () => {
  await open();
  await describeIt();
  await press('No');
  jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
  await press('Allow');
  expect(descriptions()).toHaveLength(1);
  await screen.unmount();
  await open();
  await describeIt();
  await press('No');
  expect(screen.getByText(question)).toBeTruthy();
});

it('can be changed in Settings', async () => {
  await open('/settings/privacy');
  await fireEvent.press(screen.getByRole('radio', { name: 'Allow' }));
  await act(async () => {});
  await fireEvent.press(screen.getByRole('radio', { name: 'Don’t allow' }));
  await act(async () => {});
  await screen.unmount();
  await open();
  await describeIt();
  await press('No');
  expect(screen.queryByText(question)).toBeNull();
  expect(descriptions()).toHaveLength(0);
});
