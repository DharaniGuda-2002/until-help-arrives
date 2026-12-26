import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

const escalated = 'Call 911 yourself now.';
const reminder = 'In immediate danger? Call 911 yourself.';

const open = (id: string) => renderRouter('./app', { initialUrl: `/emergency/guide/${id}` });

it.each(['kitchen_fire', 'other_fire', 'carbon_monoxide', 'medical_emergency', 'gas_leak'])(
  'tells the user to call 911 first for %s',
  async (id) => {
    await open(id);
    expect(screen.getByText(escalated)).toBeTruthy();
    expect(screen.getByText(/This app does not call 911/)).toBeTruthy();
    expect(screen.queryByText(reminder)).toBeNull();
  },
);

it.each(['extreme_heat', 'severe_storm', 'flooding', 'power_outage', 'unknown'])(
  'keeps the 911 reminder for %s',
  async (id) => {
    await open(id);
    expect(screen.getByText(reminder)).toBeTruthy();
    expect(screen.queryByText(escalated)).toBeNull();
  },
);
