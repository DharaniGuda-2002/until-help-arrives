import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { renderRouter } from 'expo-router/testing-library';
import { Platform } from 'react-native';

import { getDatabase } from '@/database/database';
import { installRelease } from '@/modules/knowledge/playbook.repository';
import { testRelease } from '@/test/release-fixture';

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));

const speak = jest.mocked(Speech.speak);
const stop = jest.mocked(Speech.stop);
const read = 'Read aloud';
const stopReading = 'Stop reading';
const disclaimer = 'This app does not call 911, dispatch responders or contact emergency services.';

const open = (id = 'power_outage') =>
  renderRouter('./app', { initialUrl: `/emergency/guide/${id}` });
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const spoken = () => speak.mock.calls.map(([text]) => text);
const emit = (index: number, event: 'onStart' | 'onDone' | 'onError') =>
  act(async () => {
    const options = speak.mock.calls[index]![1]!;
    if (event === 'onError') options.onError?.(new Error('engine'));
    else (options[event] as () => void)();
  });

beforeEach(() => {
  speak.mockReset();
  stop.mockReset().mockResolvedValue(undefined);
});

it('reads the 911 instruction and the fallback when there is no approved guide', async () => {
  await open();
  await button(read);
  expect(speak).not.toHaveBeenCalled();
  await press(read);
  expect(spoken()).toEqual([
    'In immediate danger? Call 911 yourself.',
    disclaimer,
    'No approved guide yet',
    'This app has no reviewed steps for this situation. Use the official sources below.',
  ]);
});

it('reads the stronger instruction where the screen shows it', async () => {
  await open('gas_leak');
  await press(read);
  expect(spoken().slice(0, 2)).toEqual([
    'Call 911 yourself now.',
    `This may be life-threatening. ${disclaimer}`,
  ]);
});

it('stops when asked', async () => {
  await open();
  await press(read);
  await emit(0, 'onStart');
  expect(screen.getByText(/No sound\?/)).toBeTruthy();
  stop.mockClear();
  await press(stopReading);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(await button(read)).toBeTruthy();
  expect(screen.queryByText(/No sound\?/)).toBeNull();
});

it('is ready to read again after the last line', async () => {
  await open();
  await press(read);
  await emit(0, 'onStart');
  await emit(0, 'onDone');
  expect(await button(stopReading)).toBeTruthy();
  await emit(speak.mock.calls.length - 1, 'onDone');
  expect(await button(read)).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('stops when the user leaves the screen', async () => {
  await open();
  await press(read);
  await emit(0, 'onStart');
  stop.mockClear();
  await fireEvent.press(screen.getByRole('link', { name: /^Emergency brief/ }));
  expect(stop).toHaveBeenCalledTimes(1);
});

it('stays silent if the engine starts only after the user stopped it', async () => {
  await open();
  await press(read);
  await press(stopReading);
  stop.mockClear();
  // Android keeps text that was queued while the engine was loading.
  await emit(0, 'onStart');
  expect(stop).toHaveBeenCalledTimes(1);
  expect(await button(read)).toBeTruthy();
});

describe('when reading fails', () => {
  const expectProblem = async () => {
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be read aloud/);
    expect(await button(read)).toBeTruthy();
    expect(screen.getByText(/Call 911 yourself/)).toBeTruthy();
  };

  it('says so after an error', async () => {
    await open();
    await press(read);
    await emit(0, 'onError');
    await expectProblem();
  });

  it('says so when the library throws', async () => {
    speak.mockImplementation(() => {
      throw new Error('native');
    });
    await open();
    await press(read);
    await expectProblem();
  });

  // renderRouter already uses fake timers.
  const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

  it('says so when nothing starts', async () => {
    await open();
    await press(read);
    await wait(10_000);
    await expectProblem();
  });

  it('does not give up on a long line that has started', async () => {
    await open();
    await press(read);
    await emit(0, 'onStart');
    await wait(60_000);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(await button(stopReading)).toBeTruthy();
  });

  it('clears the message on the next try', async () => {
    await open();
    await press(read);
    await emit(0, 'onError');
    await press(read);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('language', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  // The Android library rejects a language with a region and falls back to the phone's own.
  it.each([
    ['ios', 'en-US'],
    ['android', 'en'],
  ] as const)('%s gets %s', async (os, language) => {
    await open();
    await button(read);
    Platform.OS = os;
    await press(read);
    expect(speak.mock.calls[0]![1]).toMatchObject({ language });
  });
});

// Last, because the release stays installed for the rest of the file.
it('reads the approved steps, what to avoid, the sources and the review date', async () => {
  await installRelease(await getDatabase(), testRelease());
  await open('kitchen_fire');
  await screen.findByText('TEST STEP ONE');
  await press(read);
  expect(spoken().slice(2)).toEqual([
    'Step 1. TEST STEP ONE',
    'Step 2. TEST STEP TWO',
    'Avoid. TEST AVOID',
    'Sources: Test Org One, Test Org Two',
    'Saved information, last verified January 1, 2026',
  ]);
});
