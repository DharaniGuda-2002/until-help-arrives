import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Print from 'expo-print';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { NodeDatabase } from '@/test/node-sqlite';

let db: NodeDatabase;
const print = jest.mocked(Print.printAsync);

beforeEach(async () => {
  print.mockReset().mockResolvedValue(undefined);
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
const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
};
const follow = async (name: RegExp) => {
  await fireEvent.press(screen.getByRole('link', { name }));
  await settle();
};
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const save = () => press('Save emergency plan');

async function saveContact() {
  await open('/prepare/plan/contacts');
  await type('Name of contact 1', 'TEST PERSON');
  await type('Phone number of contact 1', '919-555-0100');
  await save();
  await screen.unmount();
}

it('opens from Prepare and shows what each section holds', async () => {
  await open('/prepare');
  await follow(/^Emergency plan/);
  expect(screen).toHavePathname('/prepare/plan');
  expect(screen.getByRole('link', { name: /^Emergency contacts\. Trusted people/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: /^Pets and dependents/ })).toBeTruthy();
});

it('saves contacts, and the plan shows them on return', async () => {
  await open('/prepare/plan');
  await follow(/^Emergency contacts/);
  await type('Name of contact 1', 'TEST PERSON');
  await type('Phone number of contact 1', '919-555-0100');
  await press('Add another contact');
  await type('Name of contact 2', 'SECOND PERSON');
  await press('Add another contact');
  await save();
  expect(screen.getByText('Saved on this phone.')).toBeTruthy();
  await press('Back');
  expect(
    screen.getByRole('link', { name: 'Emergency contacts. TEST PERSON, SECOND PERSON' }),
  ).toBeTruthy();
});

it('removes a contact', async () => {
  await saveContact();
  await open('/prepare/plan/contacts');
  expect(screen.getByDisplayValue('919-555-0100')).toBeTruthy();
  await press('Remove contact 1');
  await save();
  expect(screen.getByText('Your saved details were removed.')).toBeTruthy();
  expect(await db.getAllAsync('SELECT * FROM emergency_plan')).toEqual([]);
});

it.each([
  ['places', 'Nearby', 'TEST PARK'],
  ['places', 'Outside your area', 'TEST TOWN'],
  ['evacuation', 'Evacuation notes', 'TEST ROUTE'],
  ['dependents', 'Pets and dependents', 'TEST HELPER'],
])('keeps %s after a restart: %s', async (section, label, text) => {
  await open(`/prepare/plan/${section}`);
  await type(label, text);
  await save();
  await screen.unmount();
  await open(`/prepare/plan/${section}`);
  expect(screen.getByDisplayValue(text)).toBeTruthy();
});

it('counts as a step once there is a contact and a meeting place', async () => {
  await saveContact();
  await open('/prepare');
  expect(screen.getByText('Getting started · 0 of 4 steps complete.')).toBeTruthy();
  await screen.unmount();
  await open('/prepare/plan/places');
  await type('Nearby', 'TEST PARK');
  await save();
  await screen.unmount();
  await open('/prepare');
  expect(screen.getByText('1 of 4 steps complete.')).toBeTruthy();
});

it('says so when saving fails, and keeps what was entered', async () => {
  await open('/prepare/plan/evacuation');
  await type('Evacuation notes', 'TEST ROUTE');
  jest.spyOn(db, 'runAsync').mockRejectedValue(new Error('disk full'));
  await save();
  expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/);
  expect(screen.getByDisplayValue('TEST ROUTE')).toBeTruthy();
});

it('does not offer an empty form over details it could not read', async () => {
  jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('busy'));
  await open('/prepare/plan/contacts');
  expect(screen.getByRole('alert')).toHaveTextContent(/could not be opened/);
  expect(screen.queryByRole('button', { name: 'Save emergency plan' })).toBeNull();
});

it('copes with an unknown section', async () => {
  await open('/prepare/plan/other');
  expect(screen.getByText('Not found')).toBeTruthy();
});

describe('printable plan', () => {
  it('shows every section and marks the empty ones', async () => {
    await saveContact();
    await open('/prepare/plan');
    await press('Preview printable plan');
    expect(screen).toHavePathname('/prepare/plan/print');
    expect(screen.getByText('TEST PERSON: 919-555-0100')).toBeTruthy();
    expect(screen.getAllByText('Not filled in')).toHaveLength(4);
    expect(print).not.toHaveBeenCalled();
  });

  it('prints the same details, as plain text', async () => {
    await saveContact();
    await open('/prepare/plan/evacuation');
    await type('Evacuation notes', '<script>x</script> & "north"\nSECOND LINE');
    await save();
    await screen.unmount();
    await open('/prepare/plan/print');
    await press('Print or save as PDF');
    const { html } = print.mock.calls[0][0];
    expect(html).toContain('TEST PERSON: 919-555-0100');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt; &amp; &quot;north&quot;');
    expect(html).not.toContain('<script');
  });

  it('says so when nothing was printed', async () => {
    print.mockRejectedValue(new Error('cancelled'));
    await open('/prepare/plan/print');
    await press('Print or save as PDF');
    expect(screen.getByRole('alert')).toHaveTextContent(/was not printed/);
  });
});
