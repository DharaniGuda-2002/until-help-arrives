import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { isTrustedUrl } from '@/modules/knowledge/trusted-hosts';
import { recoveryNeeds } from '@/modules/recovery/needs';
import { NodeDatabase } from '@/test/node-sqlite';

let db: NodeDatabase;

beforeEach(async () => {
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});
afterEach(() => jest.restoreAllMocks());

const settle = () => act(async () => {});
const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await settle();
};
const press = async (role: 'button' | 'link' | 'checkbox', name: string | RegExp) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await settle();
};
const add = async (title: string) => {
  await fireEvent.changeText(screen.getByLabelText('New task'), title);
  await press('button', 'Add task');
};

describe('recovery needs', () => {
  it('points people who are still in danger to Get Help Now', async () => {
    await open('/recovery');
    expect(screen.getByText('Still in danger?')).toBeTruthy();
    await press('button', 'Get Help Now');
    expect(screen).toHavePathname('/emergency');
  });

  it.each(recoveryNeeds.map((need) => [need.title, need] as const))(
    '%s opens its official pages',
    async (title, need) => {
      const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await open('/recovery');
      await press('link', new RegExp(`^${title}`));
      expect(screen).toHavePathname(`/recovery/${need.id}`);
      expect(screen.getByText('Confirm availability directly')).toBeTruthy();
      for (const { name, url } of need.sources) {
        await press('link', new RegExp(`^${name.replace(/[()]/g, '\\$&')}`));
        expect(openUrl).toHaveBeenLastCalledWith(url);
      }
    },
  );

  it('links only to allowlisted sites', () => {
    const urls = recoveryNeeds.flatMap(({ sources }) => sources.map(({ url }) => url));
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.filter((url) => !isTrustedUrl(url))).toEqual([]);
  });

  it('copes with an unknown need', async () => {
    await open('/recovery/other');
    expect(screen.getByText('Not found')).toBeTruthy();
  });
});

describe('recovery checklist', () => {
  it('starts empty and suggests no tasks', async () => {
    await open('/recovery');
    await press('link', /^Your recovery checklist/);
    expect(screen).toHavePathname('/recovery/checklist');
    expect(screen.getByText('No tasks yet')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('keeps tasks and what is done after a restart', async () => {
    await open('/recovery/checklist');
    await add('  TEST TASK ONE ');
    await add('TEST TASK TWO');
    expect(screen.getByLabelText('New task')).toHaveDisplayValue('');
    await press('checkbox', 'TEST TASK ONE');
    await screen.unmount();
    await open('/recovery/checklist');
    expect(screen.getByText('1 of 2 tasks done.')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'TEST TASK ONE', checked: true })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'TEST TASK TWO', checked: false })).toBeTruthy();
  });

  it('removes only the tasks that are done', async () => {
    await open('/recovery/checklist');
    await add('TEST TASK ONE');
    await add('TEST TASK TWO');
    expect(screen.queryByRole('button', { name: 'Remove done tasks' })).toBeNull();
    await press('checkbox', 'TEST TASK ONE');
    await press('button', 'Remove done tasks');
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: 'TEST TASK TWO' })).toBeTruthy();
  });

  it('ignores an empty task', async () => {
    await open('/recovery/checklist');
    await add('   ');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('says so when saving fails, and keeps what was typed', async () => {
    await open('/recovery/checklist');
    jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
    await add('TEST TASK');
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/);
    expect(screen.getByLabelText('New task')).toHaveDisplayValue('TEST TASK');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('does not show an empty list when saved tasks cannot be read', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('busy'));
    await open('/recovery/checklist');
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be opened/);
    expect(screen.queryByText('No tasks yet')).toBeNull();
  });
});
