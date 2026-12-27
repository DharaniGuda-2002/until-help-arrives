import { fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';

const escalated = 'Call 911 yourself now.';
const words = 'the lights went off on our street';
const confirmLabel = 'I’ll show this to 911';

const open = (initialUrl: string) => renderRouter('./app', { initialUrl });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const follow = (name: RegExp) => fireEvent.press(screen.getAllByRole('link', { name })[0]!);
const type = (label: string | RegExp, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const field = (name: string) => within(screen.getByTestId(`brief-${name}`));

async function describeThenOpenCard(text = words) {
  await open('/emergency');
  await follow(/^Type it/);
  await type(/^What happened/, text);
  await press('Continue');
  await press('No');
  await follow(/^Power outage/);
  await follow(/^Emergency brief/);
}

let fetchSpy: jest.SpyInstance;
let openURL: jest.SpyInstance;

beforeEach(() => {
  fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(openURL).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});

it.each(['kitchen_fire', 'gas_leak'])('opens from the %s guide', async (id) => {
  await open(`/emergency/guide/${id}`);
  await follow(/^Emergency brief/);
  expect(screen).toHavePathname('/emergency/briefing');
});

it('starts with the chosen situation and marks the rest unknown', async () => {
  await open('/emergency/guide/power_outage');
  await follow(/^Emergency brief/);
  expect(field('whatHappened').getByText('Power outage')).toBeTruthy();
  expect(field('location').getByText('Not provided')).toBeTruthy();
  for (const name of ['peopleAffected', 'symptomsOrHazards', 'actionsTaken']) {
    expect(field(name).getByText('Not confirmed')).toBeTruthy();
  }
  expect(
    field('unknown').getByText(
      'Location, people affected, symptoms or hazards, actions taken. Confirm with dispatcher.',
    ),
  ).toBeTruthy();
});

it('starts with the user’s own words and keeps them out of the path', async () => {
  await describeThenOpenCard();
  expect(field('whatHappened').getByText(words)).toBeTruthy();
  expect(screen).toHavePathnameWithParams('/emergency/briefing?scenarioId=power_outage');
});

it('never claims to contact anyone', async () => {
  await open('/emergency/briefing?scenarioId=flooding');
  expect(screen.getByText('This card does not contact or notify emergency services.')).toBeTruthy();
  await press(confirmLabel);
  expect(screen.getByText('This card does not contact or notify emergency services.')).toBeTruthy();
  expect(screen.queryByText(/\b(sent|notified|on the way|contacted 911)\b/i)).toBeNull();
});

describe('review', () => {
  it('asks for a review first, and again after a change', async () => {
    await describeThenOpenCard();
    expect(screen.getByText('REVIEW BEFORE SHARING')).toBeTruthy();
    await press(confirmLabel);
    expect(screen.getByText('REVIEWED BY YOU')).toBeTruthy();
    expect(screen.queryByRole('button', { name: confirmLabel })).toBeNull();
    await press('Edit details');
    await type('Location', '12 Example Street');
    await press('Done');
    expect(field('location').getByText('12 Example Street')).toBeTruthy();
    expect(screen.getByText('REVIEW BEFORE SHARING')).toBeTruthy();
  });

  it('cannot confirm an empty card', async () => {
    await open('/emergency/briefing');
    expect(screen.queryByRole('button', { name: confirmLabel })).toBeNull();
    await press('Edit details');
    await type('People affected', '  ');
    await press('Done');
    expect(field('peopleAffected').getByText('Not confirmed')).toBeTruthy();
    expect(screen.queryByRole('button', { name: confirmLabel })).toBeNull();
  });

  it('lists nothing as unknown when every field is filled', async () => {
    await open('/emergency/briefing');
    await press('Edit details');
    for (const label of [
      'Location',
      'What happened',
      'People affected',
      'Symptoms or hazards',
      'Actions taken',
    ]) {
      await type(label, 'two adults');
    }
    await press('Done');
    expect(screen.queryByTestId('brief-unknown')).toBeNull();
  });

  it('lets the user clear what happened', async () => {
    await open('/emergency/briefing?scenarioId=flooding');
    await press('Edit details');
    await type('What happened', '');
    await press('Done');
    expect(field('whatHappened').getByText('Not confirmed')).toBeTruthy();
  });
});

describe('danger signs typed into the card', () => {
  it('show the 911 instruction, which stays on the guide', async () => {
    await open('/emergency/guide/power_outage');
    expect(screen.queryByText(escalated)).toBeNull();
    await follow(/^Emergency brief/);
    await press('Edit details');
    await type('Symptoms or hazards', 'she cannot breathe');
    expect(screen.getByText(escalated)).toBeTruthy();
    await type('Symptoms or hazards', '');
    expect(screen.getByText(escalated)).toBeTruthy();
    await press('Back');
    expect(screen).toHavePathname('/emergency/guide/power_outage');
    expect(screen.getByText(escalated)).toBeTruthy();
  });

  it('keeps the instruction of a situation that always escalates', async () => {
    await open('/emergency/guide/medical_emergency');
    await follow(/^Emergency brief/);
    expect(screen.getByText(escalated)).toBeTruthy();
  });
});

describe('while in Get Help Now', () => {
  it('keeps the details when the card is closed and reopened', async () => {
    await describeThenOpenCard();
    await press('Edit details');
    await type('Location', '12 Example Street');
    await press('Back');
    await follow(/^Emergency brief/);
    expect(field('location').getByText('12 Example Street')).toBeTruthy();
  });

  it('takes a new description but keeps the other fields', async () => {
    await describeThenOpenCard();
    await press('Edit details');
    await type('Location', '12 Example Street');
    await type('What happened', 'my correction');
    await press('Back');
    await press('Back');
    await press('Edit description');
    await press('Continue');
    await press('No');
    await follow(/^Power outage/);
    await follow(/^Emergency brief/);
    expect(field('whatHappened').getByText('my correction')).toBeTruthy();
    await press('Back');
    await press('Back');
    await press('Edit description');
    await type(/^What happened/, 'there is a puddle on the road');
    await press('Continue');
    await press('No');
    await follow(/^Power outage/);
    await follow(/^Emergency brief/);
    expect(field('whatHappened').getByText('there is a puddle on the road')).toBeTruthy();
    expect(field('location').getByText('12 Example Street')).toBeTruthy();
  });
});

it('clears everything when the user leaves Get Help Now', async () => {
  await open('/');
  await press('Get Help Now');
  await follow(/^Type it/);
  await type(/^What happened/, 'he cannot breathe');
  await press('Back');
  expect(screen.getByText(escalated)).toBeTruthy();
  await press('Back');
  expect(screen).toHavePathname('/');
  await press('Get Help Now');
  expect(screen.queryByText(escalated)).toBeNull();
});
