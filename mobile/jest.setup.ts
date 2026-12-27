// Tests run real SQL through Node's built-in SQLite instead of the native module.
jest.mock('expo-sqlite', () => jest.requireActual('./src/test/node-sqlite'));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_algorithm: string, text: string) =>
    jest.requireActual('node:crypto').createHash('sha256').update(text).digest('hex'),
}));
