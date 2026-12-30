import * as Location from 'expo-location';

import type { Point } from '../map/region';

export type LocationResult = Point | 'denied' | 'unavailable';

const TIMEOUT_MS = 15_000;
const RECENT_MS = 60_000;

/** True if the user has already allowed it. Never asks. */
export const hasLocationPermission = () =>
  Location.getForegroundPermissionsAsync().then(
    ({ granted }) => granted,
    () => false,
  );

/** Asks for permission if needed. The location is only used to draw the map. */
export async function findMyLocation(): Promise<LocationResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return 'denied';
    const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS });
    const position =
      recent ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), TIMEOUT_MS);
        }),
      ]));
    if (!position) return 'unavailable';
    const { latitude, longitude } = position.coords;
    return { latitude, longitude };
  } catch {
    return 'unavailable'; // For example, when location is turned off in the phone.
  } finally {
    clearTimeout(timer);
  }
}
