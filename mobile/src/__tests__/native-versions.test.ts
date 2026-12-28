import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import bundled from 'expo/bundledNativeModules.json';

const { satisfies } = jest.requireActual<{
  satisfies: (version: string, range: string) => boolean;
}>('semver');

const manifest = (name: string) => join(__dirname, '../../node_modules', name, 'package.json');

// npm can add a newer native library than this Expo version supports, and then the iPhone build fails.
it('installs the native library versions that Expo supports', () => {
  const installed = Object.entries(bundled).filter(([name]) => existsSync(manifest(name)));
  expect(installed.length).toBeGreaterThan(10);

  const wrong = installed.flatMap(([name, range]) => {
    const { version } = JSON.parse(readFileSync(manifest(name), 'utf8')) as { version: string };
    return satisfies(version, range) ? [] : [`${name} ${version}, but Expo needs ${range}`];
  });
  expect(wrong).toEqual([]);
});
