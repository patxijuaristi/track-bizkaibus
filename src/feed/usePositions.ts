import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { FeedFormatError, type VehiclePositions } from './parseVehiclePositions';

export const REFRESH_MS = 20_000;

export type LoadError = 'connection' | 'format';

/**
 * Loads the positions now and every 20 s while the app is in the foreground.
 * After a failure the last good positions are kept.
 */
export function usePositions(load: () => Promise<VehiclePositions>) {
  const [positions, setPositions] = useState<VehiclePositions | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [checkedAt, setCheckedAt] = useState(() => new Date());
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setPositions(await load());
      setError(null);
    } catch (reason) {
      setError(reason instanceof FeedFormatError ? 'format' : 'connection');
    } finally {
      busy.current = false;
      setCheckedAt(new Date());
    }
  }, [load]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      if (timer) return;
      refresh();
      timer = setInterval(refresh, REFRESH_MS);
    };

    if (AppState.currentState !== 'background') start();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') start();
      else if (state === 'background') stop();
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [refresh]);

  return { positions, error, checkedAt, refresh };
}
