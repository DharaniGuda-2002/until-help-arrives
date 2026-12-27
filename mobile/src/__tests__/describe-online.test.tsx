import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as settings from '@/modules/settings/settings';

// The check for new guides at launch has its own tests.
jest.mock('@/modules/knowledge/knowledge.sync', () => ({
  onSync: () => () => {},
  syncGuides: async () => {},
}));

const escalated = 'Call 911 yourself now.';
const pending = 'Looking for a match…';
const noMatch = 'No match found. Choose below.';
const text = 'the lights went off on our street';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const slot = () => within(screen.getByTestId('suggestion'));

async function send(description = text) {
  await fireEvent.changeText(screen.getByLabelText(/^What happened/), description);
  await press('Continue');
}

const reply = (body: unknown, status = 200) => ({
  ok: status === 200,
  status,
  json: async () => body,
});
const result = (
  candidateScenarios: string[],
  possibleWarningSignals: string[] = [],
  requiresClarification = false,
) =>
  reply({
    candidateScenarios,
    possibleWarningSignals,
    reportedFacts: [],
    missingInformation: [],
    requiresClarification,
  });

let answers: { resolve: (value: unknown) => void; reject: (error: Error) => void }[];
let fetchSpy: jest.SpyInstance;
const originalUrl = process.env.EXPO_PUBLIC_API_URL;

beforeEach(async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  answers = [];
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(
    () => new Promise((resolve, reject) => answers.push({ resolve: resolve as never, reject })),
  );
  // ai-consent.test.tsx covers what happens before the user allows it.
  await settings.saveSetting('aiSharing', 'allowed');
  await renderRouter('./app', { initialUrl: '/emergency/describe' });
});

afterEach(async () => {
  await settings.saveSetting('aiSharing', undefined);
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalUrl;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const answer = (value: unknown, index = 0) => act(async () => answers[index]!.resolve(value));

it('says what is sent before the user continues, and sends nothing while typing', async () => {
  expect(screen.getByText(/your words are sent to our server and to Claude/)).toBeTruthy();
  expect(screen.queryByText(/stays on this phone/)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(/^What happened/), text);
  expect(fetchSpy).not.toHaveBeenCalled();
});

it('sends only the description', async () => {
  await send(`  ${text} `);
  expect(fetchSpy).toHaveBeenCalledTimes(1);
  const [url, init] = fetchSpy.mock.calls[0];
  expect(url).toBe('https://api.example.test/api/v1/emergency/interpret');
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body)).toEqual({ description: text, inputMethod: 'text' });
});

it('shortens very long text to what the server accepts', async () => {
  await send('a'.repeat(3000));
  expect(JSON.parse(fetchSpy.mock.calls[0][1].body).description).toHaveLength(2000);
});

it('does not wait for the reply', async () => {
  await send();
  await press('No');
  expect(slot().getByText(pending)).toBeTruthy();
  await fireEvent.press(screen.getByRole('link', { name: /^Flooding/ }));
  expect(screen).toHavePathname('/emergency/guide/flooding');
});

it('suggests the first match and keeps the full list', async () => {
  await send();
  await press('No');
  await answer(result(['power_outage', 'severe_storm']));
  expect(slot().getAllByRole('link')).toHaveLength(1);
  expect(screen.getAllByRole('link')).toHaveLength(10);
  await fireEvent.press(slot().getByRole('link', { name: /^Power outage/ }));
  expect(screen).toHavePathnameWithParams('/emergency/guide/power_outage');
});

describe('warnings', () => {
  it('shows the 911 instruction even after "No"', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await send();
    await press('No');
    await answer(result(['power_outage'], ['the lights went off']));
    expect(screen.getByText(escalated)).toBeTruthy();
    expect(announce).toHaveBeenCalledWith(escalated);
    await fireEvent.press(slot().getByRole('link'));
    expect(screen).toHavePathnameWithParams('/emergency/guide/power_outage');
    expect(screen.getByText(escalated)).toBeTruthy();
  });

  it('reaches a guide that is already open', async () => {
    await send();
    await press('No');
    await fireEvent.press(screen.getByRole('link', { name: /^Power outage/ }));
    expect(screen.queryByText(escalated)).toBeNull();
    await answer(result([], ['the lights went off']));
    expect(screen).toHavePathname('/emergency/guide/power_outage');
    expect(screen.getByText(escalated)).toBeTruthy();
  });

  it('counts with an unknown scenario', async () => {
    await send();
    await answer(result(['earthquake'], ['the lights went off']));
    expect(screen.getByText(escalated)).toBeTruthy();
    await press('No');
    expect(slot().getByText(noMatch)).toBeTruthy();
  });

  it('never removes the instruction', async () => {
    await send('The house is on fire');
    await answer(result(['kitchen_fire']));
    expect(screen.getByText(escalated)).toBeTruthy();
  });

  it('does nothing after the user leaves', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await send();
    await press('Back');
    await answer(result([], ['the lights went off']));
    expect(announce).not.toHaveBeenCalled();
  });
});

describe('falls back to the list', () => {
  it.each<[string, unknown]>([
    ['no match', result([])],
    ['an error', reply({ error: 'interpretation_unavailable' }, 503)],
    ['an invalid reply', reply({ candidateScenarios: 'power_outage' })],
    ['an empty reply', reply(null)],
  ])('on %s', async (_, value) => {
    await send();
    await press('No');
    await answer(value);
    expect(slot().getByText(noMatch)).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(9);
  });

  it('when offline, and tries again on the next Continue', async () => {
    await send();
    await act(async () => answers[0]!.reject(new Error('offline')));
    await press('No');
    expect(slot().getByText(noMatch)).toBeTruthy();
    await press('Edit description');
    await press('Continue');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('when the server is too slow', async () => {
    jest.useFakeTimers();
    fetchSpy.mockImplementation(
      (_url, { signal }) =>
        new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    await send();
    await press('No');
    await act(async () => jest.advanceTimersByTime(25_000));
    expect(slot().getByText(noMatch)).toBeTruthy();
  });
});

it('does not send the same words twice', async () => {
  await send();
  await answer(result(['power_outage']));
  await press('No');
  await press('Edit description');
  await press('Continue');
  expect(fetchSpy).toHaveBeenCalledTimes(1);
});

it('ignores an older suggestion after an edit, but not its warning', async () => {
  await send();
  await press('No');
  await press('Edit description');
  await send('there is a puddle on the road');
  await answer(result(['flooding']), 1);
  await answer(result(['power_outage'], ['the lights went off']), 0);
  await press('No');
  expect(slot().getByRole('link', { name: /^Flooding/ })).toBeTruthy();
  expect(screen.getByText(escalated)).toBeTruthy();
});

describe('when the description is unclear', () => {
  const which = 'Which fits best?';
  const addDetails = 'Add what you see, hear or smell';
  const several = result(['power_outage', 'severe_storm', 'flooding', 'extreme_heat'], [], true);
  const vague = result([], [], true);

  it('offers up to three situations and the full list', async () => {
    await send();
    await answer(several);
    await press('No');
    expect(slot().getByText(which)).toBeTruthy();
    expect(screen.getByText('All situations')).toBeTruthy();
    const names = slot().getAllByRole('link').map((row) => row.props.accessibilityLabel);
    expect(names).toEqual([
      expect.stringMatching(/^Power outage/),
      expect.stringMatching(/^Severe weather/),
      expect.stringMatching(/^Flooding/),
    ]);
    expect(screen.getAllByRole('link')).toHaveLength(12);
    await fireEvent.press(slot().getByRole('link', { name: /^Severe weather/ }));
    expect(screen).toHavePathname('/emergency/guide/severe_storm');
  });

  it('does not repeat a situation or offer an unknown one', async () => {
    await send();
    await answer(result(['earthquake', 'flooding', 'flooding'], [], true));
    await press('No');
    expect(slot().queryByText(which)).toBeNull();
    expect(slot().getAllByRole('link')).toHaveLength(1);
  });

  it('shows one suggestion if the list is already open, so it does not move', async () => {
    await send();
    await press('No');
    await answer(several);
    expect(slot().queryByText(which)).toBeNull();
    expect(slot().getAllByRole('link')).toHaveLength(1);
  });

  it('does not get in the way of the danger question', async () => {
    await send();
    await answer(several);
    expect(screen.getByText('Is anyone hurt, trapped or in danger?')).toBeTruthy();
    expect(screen.queryByText(which)).toBeNull();
  });

  it('offers to add details once, keeping the words', async () => {
    await send();
    await press('No');
    await answer(vague);
    expect(screen.getAllByRole('link')).toHaveLength(9);
    expect(slot().getByText('No clear match yet')).toBeTruthy();
    await press(addDetails);
    expect(screen.getByLabelText(/^What happened/)).toHaveProp('value', text);
    await send(`${text} and it is dark`);
    await press('No');
    await answer(vague, 1);
    expect(screen.queryByRole('button', { name: addDetails })).toBeNull();
    expect(slot().getByText(noMatch)).toBeTruthy();
  });

  it('does not ask for more typing once the 911 instruction is showing', async () => {
    await send();
    await press('Yes');
    await answer(vague);
    expect(screen.queryByRole('button', { name: addDetails })).toBeNull();
    expect(slot().getByText(noMatch)).toBeTruthy();
  });

  it.each(['yes', null])('does not ask when the flag is %j', async (flag) => {
    await send();
    await press('No');
    await answer(result([], [], flag as never));
    expect(slot().getByText(noMatch)).toBeTruthy();
    expect(screen.queryByRole('button', { name: addDetails })).toBeNull();
  });
});

it('says so before sending words that were spoken', async () => {
  await screen.unmount();
  await renderRouter('./app', { initialUrl: '/emergency/transcript' });
  expect(screen.getByText(/your words are sent to our server and to Claude/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('What you said'), text);
  await press('Use this description');
  expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toEqual({
    description: text,
    inputMethod: 'voice',
  });
});
