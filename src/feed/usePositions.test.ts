import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { FeedFormatError, type VehiclePositions } from './parseVehiclePositions';
import { REFRESH_MS, usePositions } from './usePositions';

const DATA: VehiclePositions = { buses: [], skipped: 0 };
let changeState: (state: AppStateStatus) => void;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeState = listener as typeof changeState;
    return { remove: jest.fn() } as never;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const advance = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

it('refreshes on a timer, stops in the background and resumes at once', async () => {
  const load = jest.fn().mockResolvedValue(DATA);
  await renderHook(() => usePositions(load));
  await advance(0);
  expect(load).toHaveBeenCalledTimes(1);

  await advance(REFRESH_MS);
  expect(load).toHaveBeenCalledTimes(2);

  await act(async () => changeState('background'));
  await advance(REFRESH_MS * 5);
  expect(load).toHaveBeenCalledTimes(2);

  await act(async () => changeState('active'));
  await advance(0);
  expect(load).toHaveBeenCalledTimes(3);
});

it('keeps the last positions after an error and then recovers', async () => {
  const load = jest
    .fn()
    .mockResolvedValueOnce(DATA)
    .mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce(new FeedFormatError('changed'))
    .mockResolvedValue(DATA);
  const { result } = await renderHook(() => usePositions(load));
  await advance(0);
  expect(result.current).toMatchObject({ positions: DATA, error: null });

  await advance(REFRESH_MS);
  expect(result.current).toMatchObject({ positions: DATA, error: 'connection' });

  await advance(REFRESH_MS);
  expect(result.current.error).toBe('format');

  await advance(REFRESH_MS);
  expect(result.current.error).toBeNull();
});

it('does not start a second load while one is running', async () => {
  const load = jest.fn(() => new Promise<VehiclePositions>(() => {}));
  await renderHook(() => usePositions(load));
  await advance(REFRESH_MS * 3);
  expect(load).toHaveBeenCalledTimes(1);
});
