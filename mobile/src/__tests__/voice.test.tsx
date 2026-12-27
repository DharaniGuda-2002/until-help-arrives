import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { AppState, Platform } from 'react-native';

import { fakeSpeech as speech } from '@/test/fake-speech';

jest.mock('expo-speech-recognition', () => jest.requireActual('@/test/fake-speech').speechModule);

const escalated = 'Call 911 yourself now.';
const start = 'Start recording';
const stop = 'Stop recording';
const words = 'the lights went off on our street';

const open = (initialUrl = '/emergency/voice') => renderRouter('./app', { initialUrl });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const follow = (name: RegExp) => fireEvent.press(screen.getByRole('link', { name }));
const emit = (event: string, value?: unknown) => act(async () => speech.emit(event, value));
const say = (transcript: string, isFinal = false) =>
  emit('result', { isFinal, results: [{ transcript }] });
const transcript = () => screen.getByLabelText('What you said');

async function record(text = words) {
  await press(start);
  await emit('start');
  await say(text, true);
  await press(stop);
  await emit('end');
}

let fetchSpy: jest.SpyInstance;

beforeEach(() => {
  speech.reset();
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('opens from Get Help Now without touching the microphone', async () => {
  await open('/emergency');
  await follow(/^Speak it/);
  expect(screen).toHavePathname('/emergency/voice');
  expect(speech.module.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(speech.module.requestMicrophonePermissionsAsync).not.toHaveBeenCalled();
  expect(speech.module.start).not.toHaveBeenCalled();
  expect(screen.getByText(/may send it to Apple or Google/)).toBeTruthy();
});

it('takes the words to a review, then to the usual steps', async () => {
  await open();
  await record();
  expect(screen).toHavePathnameWithParams('/emergency/transcript');
  expect(transcript()).toHaveProp('value', words);
  await fireEvent.changeText(transcript(), `${words} again`);
  await press('Use this description');
  await press('No');
  await follow(/^Power outage/);
  await follow(/^Emergency brief/);
  expect(screen.getByText(`${words} again`)).toBeTruthy();
});

it('shows the words while the user speaks', async () => {
  await open();
  await press(start);
  await emit('start');
  expect(screen.getByText('Listening…')).toBeTruthy();
  await say('the lights');
  expect(screen.getByText('the lights')).toBeTruthy();
});

it('joins finished parts with the current one', async () => {
  await open();
  await press(start);
  await emit('start');
  await say('the lights went off', true);
  await say('on our');
  await say('on our street');
  expect(screen.getByText(words)).toBeTruthy();
  await press(stop);
  await emit('end');
  expect(transcript()).toHaveProp('value', words);
});

it('shows the 911 instruction while the user is still speaking, and keeps it', async () => {
  await open();
  await press(start);
  await emit('start');
  await say('my dad cannot breathe');
  expect(screen.getByText(escalated)).toBeTruthy();
  await say('my dad can', true);
  await emit('end');
  expect(screen.getByText(escalated)).toBeTruthy();
});

it('records again', async () => {
  await open();
  await record('wrong words');
  await press('Record again');
  expect(screen).toHavePathname('/emergency/voice');
  await record();
  expect(transcript()).toHaveProp('value', words);
});

it('never puts the words in the path, and asks for some if there are none', async () => {
  await open('/emergency/transcript');
  await press('Use this description');
  expect(screen.getByRole('alert')).toHaveTextContent(/Write a few words/);
  await press('Record again');
  expect(screen).toHavePathname('/emergency/voice');
});

describe('microphone', () => {
  it('stops when the user switches to typing', async () => {
    await open();
    await press(start);
    await emit('start');
    await follow(/^Prefer typing/);
    expect(screen).toHavePathname('/emergency/describe');
    expect(speech.module.abort).toHaveBeenCalled();
    await say(words, true);
    await emit('end');
    expect(screen).toHavePathname('/emergency/describe');
  });

  it('does not start if the user leaves during the permission question', async () => {
    let allow!: (value: unknown) => void;
    speech.module.requestPermissionsAsync.mockReturnValue(
      new Promise((resolve) => (allow = resolve)) as never,
    );
    await open();
    await press(start);
    await follow(/^Prefer typing/);
    await act(async () => allow({ granted: true }));
    expect(speech.module.start).not.toHaveBeenCalled();
  });

  it('stops when the app goes to the background, and keeps the words', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    const goTo = (state: 'inactive' | 'background') =>
      act(async () => listen.mock.calls.forEach(([, listener]) => listener(state)));
    await open();
    await press(start);
    await emit('start');
    await say(words);
    await goTo('inactive');
    expect(speech.module.stop).not.toHaveBeenCalled();
    await goTo('background');
    expect(speech.module.stop).toHaveBeenCalledTimes(1);
    await emit('end');
    expect(transcript()).toHaveProp('value', words);
  });

  it('finishes even if the phone never confirms the stop', async () => {
    await open();
    await press(start);
    await emit('start');
    await say(words);
    jest.useFakeTimers();
    await press(stop);
    await act(async () => jest.advanceTimersByTime(3000));
    expect(transcript()).toHaveProp('value', words);
  });
});

describe('recognition on the phone', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it.each([
    ['ios', true, [], true],
    ['ios', false, [], false],
    ['android', true, ['en-US'], true],
    ['android', true, ['es-ES'], false],
    ['android', false, ['en-US'], false],
  ] as const)('%s, supported %s, languages %j: %s', async (os, supported, languages, expected) => {
    Platform.OS = os;
    speech.module.supportsOnDeviceRecognition.mockReturnValue(supported);
    speech.module.getSupportedLocales.mockResolvedValue({ installedLocales: [...languages] });
    await open();
    await press(start);
    expect(speech.module.start).toHaveBeenCalledWith(
      expect.objectContaining({ lang: 'en-US', requiresOnDeviceRecognition: expected }),
    );
    // iOS needs the second permission only when audio goes to Apple.
    const { requestPermissionsAsync, requestMicrophonePermissionsAsync } = speech.module;
    expect(requestMicrophonePermissionsAsync).toHaveBeenCalledTimes(expected ? 1 : 0);
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(expected ? 0 : 1);
  });
});

describe('when voice does not work', () => {
  const expectProblem = (text: RegExp) => {
    expect(screen.getByRole('alert')).toHaveTextContent(text);
    expect(screen).toHavePathname('/emergency/voice');
    expect(screen.getByRole('link', { name: /^Prefer typing/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: start })).toBeTruthy();
  };

  it('explains a refused permission', async () => {
    speech.module.requestPermissionsAsync.mockResolvedValue({ granted: false });
    await open();
    await press(start);
    expectProblem(/Microphone access is off/);
    expect(speech.module.start).not.toHaveBeenCalled();
  });

  it('says when it heard nothing', async () => {
    await open();
    await press(start);
    await emit('start');
    await emit('error', { error: 'no-speech' });
    await emit('end');
    expectProblem(/did not hear any words/);
  });

  it.each(['network', 'audio-capture', 'not-allowed', 'service-not-allowed'])(
    'offers typing after the error "%s"',
    async (error) => {
      await open();
      await press(start);
      await emit('start');
      await emit('error', { error });
      await emit('end');
      expectProblem(/Voice is not working/);
    },
  );

  it('keeps the words said before an error', async () => {
    await open();
    await press(start);
    await emit('start');
    await say(words);
    await emit('error', { error: 'network' });
    await emit('end');
    expect(transcript()).toHaveProp('value', words);
  });

  it('works without a recognizer or the native library', async () => {
    speech.module.isRecognitionAvailable.mockReturnValue(false);
    await open();
    await press(start);
    expectProblem(/Voice is not available/);
  });

  it('survives an unexpected failure', async () => {
    speech.module.start.mockImplementation(() => {
      throw new Error('native');
    });
    await open();
    await press(start);
    expectProblem(/Voice is not working/);
  });

  it('clears the message on the next try', async () => {
    await open();
    await press(start);
    await emit('error', { error: 'no-speech' });
    await emit('end');
    await press(start);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
