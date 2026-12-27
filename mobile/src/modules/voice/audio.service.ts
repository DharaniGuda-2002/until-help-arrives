import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import helpSound from '../../../assets/audio/help.mp3';

const startTimeoutMs = 5000;
const keepAwakeTag = 'help-sound';

/**
 * Repeats the help message until it is stopped. Call only after the user taps.
 * Returns a function that stops it. onEnd runs only if something else ends the sound.
 */
export function playHelpSound(onEnd: (hasFailed: boolean) => void): () => void {
  let player: AudioPlayer | undefined;
  let isDone = false;
  let hasStarted = false;

  function stop() {
    if (isDone) return;
    isDone = true;
    clearTimeout(startTimer);
    player?.remove();
    deactivateKeepAwake(keepAwakeTag).catch(() => {});
  }

  function end(hasFailed: boolean) {
    if (isDone) return;
    stop();
    onEnd(hasFailed);
  }

  const startTimer = setTimeout(() => end(true), startTimeoutMs);

  async function begin() {
    // Loud and through the speaker, even in silent mode or after voice input.
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'doNotMix',
      allowsRecording: false,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    }).catch(() => {});
    if (isDone) return;
    // A locked phone would stop the sound.
    activateKeepAwakeAsync(keepAwakeTag).catch(() => {});
    player = createAudioPlayer(helpSound);
    player.loop = true;
    player.addListener('playbackStatusUpdate', ({ playing, isBuffering, error }) => {
      if (error) return end(true);
      if (playing) {
        hasStarted = true;
        clearTimeout(startTimer);
      } else if (hasStarted && !isBuffering) {
        // A phone call or another app stopped it.
        end(false);
      }
    });
    player.play();
  }

  begin().catch(() => end(true));
  return stop;
}
