type Listener = (value: unknown) => void;

const listeners: Record<string, Set<Listener>> = {};

const module = {
  isRecognitionAvailable: jest.fn<boolean, []>(),
  supportsOnDeviceRecognition: jest.fn<boolean, []>(),
  getSupportedLocales: jest.fn<Promise<{ installedLocales: string[] }>, [object]>(),
  requestPermissionsAsync: jest.fn<Promise<{ granted: boolean }>, []>(),
  requestMicrophonePermissionsAsync: jest.fn<Promise<{ granted: boolean }>, []>(),
  start: jest.fn<void, [object]>(),
  stop: jest.fn<void, []>(),
  abort: jest.fn<void, []>(),
  addListener(event: string, listener: Listener) {
    (listeners[event] ??= new Set()).add(listener);
    return { remove: () => listeners[event]!.delete(listener) };
  },
};

/** Stands in for the phone's speech recognizer. Tests send its events by hand. */
export const fakeSpeech = {
  module,
  emit: (event: string, value?: unknown) =>
    [...(listeners[event] ?? [])].forEach((listener) => listener(value)),
  reset() {
    Object.values(listeners).forEach((set) => set.clear());
    Object.values(module).forEach((fn) => 'mockReset' in fn && fn.mockReset());
    module.isRecognitionAvailable.mockReturnValue(true);
    module.supportsOnDeviceRecognition.mockReturnValue(false);
    module.getSupportedLocales.mockResolvedValue({ installedLocales: [] });
    module.requestPermissionsAsync.mockResolvedValue({ granted: true });
    module.requestMicrophonePermissionsAsync.mockResolvedValue({ granted: true });
  },
};

export const speechModule = { ExpoSpeechRecognitionModule: module };
