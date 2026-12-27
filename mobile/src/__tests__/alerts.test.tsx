import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import * as database from '@/database/database';
import { migrate } from '@/database/migrations';
import { forgetAlerts } from '@/modules/alerts/alerts';
import { useServer as startServer } from '@/test/fake-server';
import { NodeDatabase } from '@/test/node-sqlite';

const now = new Date('2026-12-27T17:00:00Z');
const minutes = (count: number) => count * 60_000;
const later = (count: number) => new Date(now.getTime() + minutes(count)).toISOString();

const alert = {
  id: 'tornado',
  event: 'Tornado Warning',
  severity: 'Extreme',
  area: 'Wake, NC',
  sender: 'NWS Raleigh NC',
  sentAt: later(-10),
  startsAt: later(-5),
  endsAt: later(60),
  description: 'TEST LINE ONE\nLINE TWO\n\n* WHAT...TEST DETAIL',
  instruction: 'TEST TAKE\nCOVER',
};
const heat = { ...alert, id: 'heat', event: 'Heat Advisory', severity: 'Moderate', area: 'Durham, NC' };

type Reply = object[] | 'fail';
const serve = (raleigh: Reply, durham: Reply) =>
  startServer(async (path) => {
    if (!path.startsWith('/api/v1/alerts')) return new Response('', { status: 503 });
    const alerts = path.endsWith('raleigh') ? raleigh : durham;
    return alerts === 'fail' ? new Response('', { status: 503 }) : Response.json({ alerts });
  });

const open = async (initialUrl: string) => {
  await renderRouter('./app', { initialUrl });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(100);
  });
};
const card = () => screen.getByTestId('notice-Around your area');

let db: NodeDatabase;

beforeEach(async () => {
  jest.useFakeTimers({ now });
  forgetAlerts();
  db = new NodeDatabase();
  await migrate(db);
  jest.spyOn(database, 'getDatabase').mockResolvedValue(db);
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('Home', () => {
  it('names the alerts for both cities and opens them', async () => {
    serve([alert], [heat]);
    await open('/');
    expect(card()).toHaveTextContent(/Tornado Warning, Heat Advisory/);
    await fireEvent.press(screen.getByRole('button', { name: 'See weather alerts' }));
    expect(screen).toHavePathname('/alerts');
  });

  it('says when it last checked, if there are none', async () => {
    serve([], []);
    await open('/');
    expect(card()).toHaveTextContent(/No active weather alerts as of Dec 27, 12:00\sPM/);
    expect(card()).toHaveTextContent(/official sources/);
  });

  it.each([
    ['both checks fail', 'fail', 'fail'],
    ['one check fails', [], 'fail'],
    ['the reply is not valid', [{ ...alert, endsAt: 'soon' }], []],
  ] as [string, Reply, Reply][])('never says there are none when %s', async (_name, a, b) => {
    serve(a, b);
    await open('/');
    expect(card()).toHaveTextContent(/Could not check/);
    expect(card()).not.toHaveTextContent(/No active/);
  });

  it('checks again after five minutes', async () => {
    serve([], []);
    await open('/');
    serve([alert], []);
    await act(() => jest.advanceTimersByTimeAsync(minutes(5)));
    expect(card()).toHaveTextContent(/Tornado Warning/);
  });

  it('stops saying there are none once the last check is old', async () => {
    serve([], []);
    await open('/');
    serve('fail', 'fail');
    await act(() => jest.advanceTimersByTimeAsync(minutes(15)));
    expect(card()).not.toHaveTextContent(/No active/);
    expect(card()).toHaveTextContent(/Could not check for new alerts/);
  });
});

describe('alerts screen', () => {
  it('shows the official text word for word, with its sender and times', async () => {
    serve([alert], []);
    await open('/alerts');
    expect(screen.getByText('Tornado Warning')).toBeTruthy();
    expect(screen.getByText('Severity: Extreme')).toBeTruthy();
    expect(screen.getByText('TEST TAKE COVER')).toBeTruthy();
    expect(screen.getByText(/Wake, NC/)).toBeTruthy();
    expect(screen.getByText(/NWS Raleigh NC/)).toBeTruthy();
    expect(screen.getByText(/Until Dec 27, 1:00\sPM/)).toBeTruthy();
    expect(screen.queryByText(/TEST DETAIL/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Show full alert: Tornado Warning' }));
    expect(screen.getByText('TEST LINE ONE LINE TWO\n\n* WHAT...TEST DETAIL')).toBeTruthy();
  });

  it('shows one city when chosen, and an alert for both only once', async () => {
    const shared = { ...alert, id: 'shared', event: 'Winter Storm Watch' };
    serve([alert, shared], [heat, shared]);
    await open('/alerts');
    expect(screen.getAllByText('Winter Storm Watch')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('radio', { name: 'Durham' }));
    expect(screen.queryByText('Tornado Warning')).toBeNull();
    expect(screen.getByText('Heat Advisory')).toBeTruthy();
    expect(screen.getByText('Winter Storm Watch')).toBeTruthy();
  });

  it('points out alerts that the chosen city leaves out', async () => {
    serve([], [heat]);
    await open('/alerts');
    expect(screen.queryByText('More alerts nearby')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Raleigh' }));
    expect(screen.getByText('More alerts nearby')).toBeTruthy();
  });

  it('puts the most severe alert first', async () => {
    serve([heat], [alert]);
    await open('/alerts');
    const names = screen.getAllByText(/^(Tornado Warning|Heat Advisory)$/);
    expect(names.map((name) => name.props.children)).toEqual(['Tornado Warning', 'Heat Advisory']);
  });

  it('labels saved alerts as saved, and leaves out those that ended', async () => {
    serve([alert, { ...heat, endsAt: later(20) }], []);
    await open('/alerts');
    forgetAlerts();
    await screen.unmount();
    jest.setSystemTime(now.getTime() + minutes(30));
    serve('fail', 'fail');
    await open('/alerts');
    expect(screen.getByText('Tornado Warning')).toBeTruthy();
    expect(screen.queryByText('Heat Advisory')).toBeNull();
    expect(screen.getByText(/Saved information from Dec 27, 12:00\sPM/)).toBeTruthy();
  });

  it('can check again', async () => {
    serve('fail', 'fail');
    await open('/alerts');
    serve([alert], []);
    await fireEvent.press(screen.getByRole('button', { name: 'Check again' }));
    await act(() => jest.advanceTimersByTimeAsync(100));
    expect(screen.getByText('Tornado Warning')).toBeTruthy();
  });

  it('works when the database cannot be opened', async () => {
    jest.spyOn(database, 'getDatabase').mockRejectedValue(new Error('disk full'));
    serve([alert], []);
    await open('/alerts');
    expect(screen.getByText('Tornado Warning')).toBeTruthy();
  });

  it('links to the official websites', async () => {
    serve([], []);
    await open('/alerts');
    expect(screen.getByRole('link', { name: /^National Weather Service Raleigh/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /^City of Durham/ })).toBeTruthy();
  });
});

describe('emergency guides', () => {
  it.each(['severe_storm', 'flooding'])('links to the alerts from %s', async (id) => {
    serve([alert], []);
    await open(`/emergency/guide/${id}`);
    await fireEvent.press(screen.getByRole('link', { name: /^Weather alerts/ }));
    expect(screen).toHavePathname('/alerts');
  });

  it('does not link to them from other guides, or without a server', async () => {
    serve([], []);
    await open('/emergency/guide/kitchen_fire');
    expect(screen.queryByRole('link', { name: /^Weather alerts/ })).toBeNull();
    await screen.unmount();
    delete process.env.EXPO_PUBLIC_API_URL;
    await open('/emergency/guide/flooding');
    expect(screen.queryByRole('link', { name: /^Weather alerts/ })).toBeNull();
  });
});
