import { act, render } from '@testing-library/react-native';

import { LoadingScreen, MAX_MS, MIN_MS } from './LoadingScreen';

const LEAVE_MS = 1000;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const advance = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

it('stays for a minimum time and then leaves', async () => {
  const onFinished = jest.fn();
  await render(<LoadingScreen message="Loading" done onFinished={onFinished} />);
  await advance(MIN_MS - 100);
  expect(onFinished).not.toHaveBeenCalled();
  // Two steps: the exit starts when React has rendered the first one.
  await advance(100);
  await advance(LEAVE_MS);
  expect(onFinished).toHaveBeenCalledTimes(1);
});

it('does not wait for ever', async () => {
  const onFinished = jest.fn();
  await render(<LoadingScreen message="Loading" done={false} onFinished={onFinished} />);
  await advance(MIN_MS + LEAVE_MS);
  expect(onFinished).not.toHaveBeenCalled();
  await advance(MAX_MS);
  await advance(LEAVE_MS);
  expect(onFinished).toHaveBeenCalledTimes(1);
});
