// Tests run real SQL through Node's built-in SQLite instead of the native module.
jest.mock('expo-sqlite', () => jest.requireActual('./src/test/node-sqlite'));
