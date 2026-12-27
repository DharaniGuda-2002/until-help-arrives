import { AppState, Platform } from 'react-native';

type SpeechLibrary = typeof import('expo-speech-recognition');

export type VoiceProblem = 'unavailable' | 'denied' | 'silent' | 'failed';

interface VoiceHandlers {
  onListening: () => void;
  /** All words so far, including ones that may still change. */
  onWords: (words: string) => void;
  /** Called once. A problem is given only when there are no words to use. */
  onEnd: (words: string, problem: VoiceProblem | null) => void;
}

export interface VoiceSession {
  /** Stops listening and waits briefly for the last words. */
  stop: () => void;
  /** Turns the microphone off at once. No handler runs afterwards. */
  cancel: () => void;
}

// The danger-sign rules and the app are in English only.
const language = 'en-US';
const stopTimeoutMs = 3000;
// Android can list its downloaded languages from version 13.
const androidWithLanguageList = 33;

/** Null in Expo Go, which does not include the native library. */
function loadModule() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('expo-speech-recognition') as SpeechLibrary).ExpoSpeechRecognitionModule;
  } catch {
    return null;
  }
}

type SpeechModule = NonNullable<ReturnType<typeof loadModule>>;

/** When true, the audio does not leave the phone. */
async function canStayOnDevice(speech: SpeechModule): Promise<boolean> {
  if (!speech.supportsOnDeviceRecognition()) return false;
  if (Platform.OS === 'ios') return true;
  if (Number(Platform.Version) < androidWithLanguageList) return false;
  try {
    const { installedLocales } = await speech.getSupportedLocales({});
    return installedLocales.includes(language);
  } catch {
    return false;
  }
}

/** Starts the microphone. Call only after the user taps. Never log the words. */
export function startListening({ onListening, onWords, onEnd }: VoiceHandlers): VoiceSession {
  const speech = loadModule();
  const finished: string[] = [];
  const subscriptions: { remove: () => void }[] = [];
  let current = '';
  let isDone = false;
  let hasStarted = false;
  let problem: VoiceProblem = 'silent';
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  const words = () => [...finished, current].join(' ').replace(/\s+/g, ' ').trim();

  function close() {
    isDone = true;
    clearTimeout(stopTimer);
    subscriptions.forEach((subscription) => subscription.remove());
  }

  function end() {
    if (isDone) return;
    close();
    onEnd(words(), words() ? null : problem);
  }

  function endWith(reason: VoiceProblem) {
    problem = reason;
    end();
  }

  function abort() {
    if (hasStarted) speech?.abort();
  }

  function stop() {
    if (isDone) return;
    if (!hasStarted) return end();
    speech?.stop();
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      abort();
      end();
    }, stopTimeoutMs);
  }

  async function begin(module: SpeechModule) {
    if (!module.isRecognitionAvailable()) return endWith('unavailable');
    const onDevice = await canStayOnDevice(module);
    if (isDone) return;
    const { granted } = onDevice
      ? await module.requestMicrophonePermissionsAsync()
      : await module.requestPermissionsAsync();
    if (isDone) return;
    if (!granted) return endWith('denied');

    subscriptions.push(
      module.addListener('start', onListening),
      module.addListener('result', ({ isFinal, results }) => {
        const text = results[0]?.transcript ?? '';
        if (isFinal) finished.push(text);
        current = isFinal ? '' : text;
        onWords(words());
      }),
      module.addListener('error', ({ error }) => {
        problem = error === 'no-speech' || error === 'speech-timeout' ? 'silent' : 'failed';
      }),
      module.addListener('end', end),
      // Added after the permission question, which also hides the app on Android.
      AppState.addEventListener('change', (state) => {
        if (state === 'background') stop();
      }),
    );
    hasStarted = true;
    module.start({
      lang: language,
      interimResults: true,
      maxAlternatives: 1,
      continuous: true,
      requiresOnDeviceRecognition: onDevice,
    });
  }

  if (speech) begin(speech).catch(() => endWith('failed'));
  // Later, so that the caller has the session before any handler runs.
  else void Promise.resolve().then(() => endWith('unavailable'));

  return {
    stop,
    cancel() {
      if (isDone) return;
      close();
      abort();
    },
  };
}
