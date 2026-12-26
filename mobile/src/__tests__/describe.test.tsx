import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

const escalated = 'Call 911 yourself now.';
const reminder = 'In immediate danger? Call 911 yourself.';
const question = 'Is anyone hurt, trapped or in danger?';

const open = (initialUrl = '/emergency/describe') => renderRouter('./app', { initialUrl });
const type = (text: string) => fireEvent.changeText(screen.getByLabelText(/^What happened/), text);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const choose = (name: RegExp) => fireEvent.press(screen.getByRole('link', { name }));

function expectEscalated() {
  expect(screen.getByText(escalated)).toBeTruthy();
  expect(screen.queryByText(reminder)).toBeNull();
}

function expectReminder() {
  expect(screen.getByText(reminder)).toBeTruthy();
  expect(screen.queryByText(escalated)).toBeNull();
}

let fetchSpy: jest.SpyInstance;

beforeEach(() => {
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});

it('opens from Get Help Now', async () => {
  await open('/emergency');
  await choose(/^Type it/);
  expect(screen).toHavePathname('/emergency/describe');
  expectReminder();
});

it('shows the 911 instruction while typing, before Continue', async () => {
  await open();
  await type('There is smoke coming from the kitchen');
  expectEscalated();
});

it('keeps the instruction after the words are deleted', async () => {
  await open();
  await type('he cannot breathe');
  await type('');
  expectEscalated();
});

it('skips the question when a danger sign was found', async () => {
  await open();
  await type('The house is on fire');
  await press('Continue');
  expect(screen.queryByText(question)).toBeNull();
  expect(screen.getByText('Choose the closest situation')).toBeTruthy();
  expectEscalated();
});

describe('when no danger sign is found', () => {
  beforeEach(async () => {
    await open();
    await type('he got hit by a car');
    await press('Continue');
  });

  it('asks whether anyone is in danger', () => {
    expect(screen.getByText(question)).toBeTruthy();
    expectReminder();
  });

  it.each(['Yes', 'Not sure'])('"%s" shows the instruction and carries it to the guide', async (answer) => {
    await press(answer);
    expectEscalated();
    await choose(/^Power outage/);
    expect(screen).toHavePathname('/emergency/guide/power_outage');
    expectEscalated();
  });

  it('"No" keeps the reminder and never says it is safe', async () => {
    await press('No');
    expectReminder();
    expect(screen.queryByText(/safe\b|no danger|fine/i)).toBeNull();
    await choose(/^Power outage/);
    expectReminder();
  });

  it('lets the user edit the description', async () => {
    await press('Edit description');
    expect(screen.getByLabelText(/^What happened/)).toHaveProp('value', 'he got hit by a car');
  });

  it('keeps an earlier Yes after editing', async () => {
    await press('Yes');
    await press('Edit description');
    expectEscalated();
    await press('Continue');
    expect(screen.queryByText(question)).toBeNull();
  });
});

it.each(['', '   \n'])('asks for a few words when the text is %j', async (text) => {
  await open();
  await type(text);
  await press('Continue');
  expect(screen.getByRole('alert')).toHaveTextContent(/Write a few words/);
  expect(screen.queryByText(question)).toBeNull();
  await type('the power is out');
  expect(screen.queryByRole('alert')).toBeNull();
});

it('never puts the description in the path', async () => {
  await open();
  await type('The house is on fire');
  await press('Continue');
  await choose(/^Kitchen fire/);
  expect(screen).toHavePathnameWithParams('/emergency/guide/kitchen_fire?escalated=true');
});

it('says the description stays on the phone', async () => {
  await open();
  expect(screen.getByText(/stays on this phone/)).toBeTruthy();
});

it('shows no suggestion without a server', async () => {
  await open();
  await type('The house is on fire');
  await press('Continue');
  expect(screen.queryByTestId('suggestion')).toBeNull();
});
