import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Audio from 'expo-audio';
import * as KeepAwake from 'expo-keep-awake';
import { renderRouter } from 'expo-router/testing-library';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(),
  deactivateKeepAwake: jest.fn(),
}));

const create = jest.mocked(Audio.createAudioPlayer);
const setMode = jest.mocked(Audio.setAudioModeAsync);
const keepAwake = jest.mocked(KeepAwake.activateKeepAwakeAsync);
const allowSleep = jest.mocked(KeepAwake.deactivateKeepAwake);
const play = 'Play help sound';
const stop = 'Stop help sound';

let report: (status: object) => void;
const player = {
  loop: false,
  play: jest.fn(),
  remove: jest.fn(),
  addListener: jest.fn((_event: string, listener: typeof report) => {
    report = listener;
    return { remove: jest.fn() };
  }),
};

const open = () => renderRouter('./app', { initialUrl: '/emergency/help-sound' });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const status = (value: object) =>
  act(async () => report({ playing: true, isBuffering: false, error: null, ...value }));

beforeEach(() => {
  jest.clearAllMocks();
  player.loop = false;
  player.play.mockReset();
  create.mockReset().mockReturnValue(player as never);
  setMode.mockReset().mockResolvedValue(undefined);
  keepAwake.mockReset().mockResolvedValue(undefined);
  allowSleep.mockReset().mockResolvedValue(undefined);
});

it('opens from Get Help Now without playing', async () => {
  await renderRouter('./app', { initialUrl: '/emergency' });
  await fireEvent.press(screen.getByRole('link', { name: /^Help sound/ }));
  expect(screen).toHavePathname('/emergency/help-sound');
  expect(create).not.toHaveBeenCalled();
  expect(screen.getByText('“Help! Please come here and call 911!”')).toBeTruthy();
  expect(screen.getByText(/does not call 911, dispatch responders or guarantee/)).toBeTruthy();
});

it('repeats out loud, even in silent mode, until the user stops it', async () => {
  await open();
  await press(play);
  expect(setMode).toHaveBeenCalledWith(
    expect.objectContaining({ playsInSilentMode: true, allowsRecording: false }),
  );
  expect(player.loop).toBe(true);
  expect(player.play).toHaveBeenCalledTimes(1);
  await status({});
  expect(screen.getByText(/volume all the way up/)).toBeTruthy();
  expect(keepAwake).toHaveBeenCalledTimes(1);
  expect(player.remove).not.toHaveBeenCalled();
  await press(stop);
  expect(player.remove).toHaveBeenCalledTimes(1);
  expect(allowSleep).toHaveBeenCalledTimes(1);
  await press(play);
  expect(player.play).toHaveBeenCalledTimes(2);
});

it('stops when the user leaves the screen', async () => {
  await renderRouter('./app', { initialUrl: '/emergency' });
  await fireEvent.press(screen.getByRole('link', { name: /^Help sound/ }));
  await press(play);
  await status({});
  await fireEvent.press(screen.getByRole('button', { name: /Back/ }));
  expect(screen).toHavePathname('/emergency');
  expect(player.remove).toHaveBeenCalledTimes(1);
});

it('does not play if the user stops it while the phone gets ready', async () => {
  let ready!: () => void;
  setMode.mockReturnValue(new Promise((resolve) => (ready = resolve as () => void)));
  await open();
  await press(play);
  await press(stop);
  await act(async () => ready());
  expect(create).not.toHaveBeenCalled();
});

it('does not claim to play after something else stops the sound', async () => {
  await open();
  await press(play);
  await status({});
  await status({ playing: false });
  expect(screen.getByRole('button', { name: play })).toBeTruthy();
  expect(player.remove).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('waits through buffering', async () => {
  await open();
  await press(play);
  await status({ playing: false, isBuffering: true });
  await status({ playing: false });
  expect(screen.getByRole('button', { name: stop })).toBeTruthy();
  await status({});
  await status({ playing: false, isBuffering: true });
  expect(screen.getByRole('button', { name: stop })).toBeTruthy();
});

it('plays even if the audio settings or the screen lock cannot be changed', async () => {
  setMode.mockRejectedValue(new Error('mode'));
  keepAwake.mockRejectedValue(new Error('awake'));
  allowSleep.mockRejectedValue(new Error('awake'));
  await open();
  await press(play);
  await status({});
  expect(player.play).toHaveBeenCalledTimes(1);
  await press(stop);
  expect(screen.queryByRole('alert')).toBeNull();
});

describe('when the sound cannot play', () => {
  const expectProblem = () => {
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be played/);
    expect(screen.getByRole('button', { name: play })).toBeTruthy();
  };

  it('says so after a playback error', async () => {
    await open();
    await press(play);
    await status({ playing: false, error: 'decoder' });
    expectProblem();
    expect(player.remove).toHaveBeenCalledTimes(1);
  });

  it('says so when the library throws', async () => {
    create.mockImplementation(() => {
      throw new Error('native');
    });
    await open();
    await press(play);
    expectProblem();
  });

  it('says so when nothing starts', async () => {
    await open();
    await press(play);
    // renderRouter already uses fake timers.
    await act(async () => jest.advanceTimersByTime(5000));
    expectProblem();
  });

  it('clears the message on the next try', async () => {
    await open();
    await press(play);
    await status({ playing: false, error: 'decoder' });
    await press(play);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
