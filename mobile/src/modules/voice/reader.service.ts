import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

// A phone may load its speech engine first.
const startTimeoutMs = 10_000;

function stopSpeech() {
  Speech.stop().catch(() => {});
}

/**
 * Reads the lines with the phone's own voice. Call only after the user taps.
 * Returns a function that stops the reading; onEnd does not run after it.
 */
export function readAloud(
  lines: readonly string[],
  onEnd: (hasFailed: boolean) => void,
): () => void {
  let isDone = false;

  function cancel() {
    if (isDone) return;
    isDone = true;
    clearTimeout(startTimer);
    stopSpeech();
  }

  function end(hasFailed: boolean) {
    if (isDone) return;
    cancel();
    onEnd(hasFailed);
  }

  const startTimer = setTimeout(() => end(true), startTimeoutMs);

  try {
    lines.forEach((line, index) =>
      Speech.speak(line, {
        // The Android library accepts only a language without a region.
        language: Platform.OS === 'android' ? 'en' : 'en-US',
        // Voice input changes the app's own audio settings, so do not share them.
        useApplicationAudioSession: false,
        onStart: () => {
          clearTimeout(startTimer);
          // Android still speaks text that was queued while its engine was loading.
          if (isDone) stopSpeech();
        },
        onDone: () => {
          if (index === lines.length - 1) end(false);
        },
        onError: () => end(true),
      }),
    );
  } catch {
    // Later, so that the caller has the stop function before onEnd runs.
    void Promise.resolve().then(() => end(true));
  }

  return cancel;
}
