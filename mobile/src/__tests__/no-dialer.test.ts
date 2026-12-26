import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');

function sources(dir: string): string[] {
  return readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'))
    .map((file) => join(root, dir, file));
}

it('never dials: no source file contains a phone or text-message link', () => {
  const files = [...sources('app'), ...sources('src')];
  expect(files.length).toBeGreaterThan(0);
  const offenders = files.filter((f) => /\b(tel|telprompt|sms):/i.test(readFileSync(f, 'utf8')));
  expect(offenders).toEqual([]);
});
