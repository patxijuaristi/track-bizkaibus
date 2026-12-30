export type Point = { latitude: number; longitude: number };
export type Region = Point & { latitudeDelta: number; longitudeDelta: number };

export const BIZKAIA: Region = {
  latitude: 43.24,
  longitude: -2.93,
  latitudeDelta: 0.6,
  longitudeDelta: 0.9,
};

const MARGIN = 1.4;
/** Keeps some streets in view when there is only one bus. */
const MIN_DELTA = 0.06;

/** Region that shows all the points, or null if there are none. */
export function regionFor(points: Point[]): Region | null {
  if (points.length === 0) return null;
  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);
  const south = Math.min(...latitudes);
  const north = Math.max(...latitudes);
  const west = Math.min(...longitudes);
  const east = Math.max(...longitudes);
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max((north - south) * MARGIN, MIN_DELTA),
    longitudeDelta: Math.max((east - west) * MARGIN, MIN_DELTA),
  };
}
