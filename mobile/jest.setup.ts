// Tests run real SQL through Node's built-in SQLite instead of the native module.
jest.mock('expo-sqlite', () => jest.requireActual('./src/test/node-sqlite'));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_algorithm: string, text: string) =>
    jest.requireActual('node:crypto').createHash('sha256').update(text).digest('hex'),
}));
jest.mock('@maplibre/maplibre-react-native', () => jest.requireActual('./src/test/fake-map'));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false })),
  getCurrentPositionAsync: jest.fn(),
}));
jest.mock('expo-print', () => ({ printAsync: jest.fn(async () => {}) }));
// An empty release, so that tests do not depend on what is published. release.test.ts checks the real one.
jest.mock('@/modules/knowledge/bundled-release', () => ({
  bundledRelease: { version: 1, publishedAt: '2026-01-01', sources: [], playbooks: [], resources: [] },
}));
