import type { Bus } from '../feed/parseVehiclePositions';
import type { Point } from '../map/region';
import { variantOf } from './direction';
import data from './routes.json';

/** `metres` is the distance from the start of the route. */
export type Stop = Point & { id: number; name: string; metres: number };
export type Route = { path: Point[]; stops: Stop[] };

type RawRoute = { path: string; stops: number[]; metres: number[] };

const routes = data.routes as Record<string, RawRoute | undefined>;
const stops = data.stops as unknown as Record<string, [string, number, number]>;

/** Reads Google's encoded polyline format. */
export function decodePath(text: string): Point[] {
  const points: Point[] = [];
  const position = [0, 0];
  let index = 0;
  while (index < text.length) {
    for (const axis of [0, 1]) {
      let value = 0;
      let shift = 0;
      let chunk: number;
      do {
        chunk = text.charCodeAt(index++) - 63;
        value |= (chunk & 0x1f) << shift;
        shift += 5;
      } while (chunk >= 0x20);
      position[axis] += value & 1 ? ~(value >> 1) : value >> 1;
    }
    points.push({ latitude: position[0] / 1e5, longitude: position[1] / 1e5 });
  }
  return points;
}

/** Path and stops of a route variant, or null if it is newer than the bundled timetable. */
export function routeOf(variant: string | null): Route | null {
  const route = variant === null ? undefined : routes[variant];
  if (!route) return null;
  return {
    path: decodePath(route.path),
    stops: route.stops.map((id, i) => {
      const [name, latitude, longitude] = stops[id];
      return { id, name, latitude, longitude, metres: route.metres[i] };
    }),
  };
}

/** Farther than this, the bus is not following its route: a diversion, for example. */
const OFF_ROUTE_METRES = 150;
/** Room for the difference between the position of a stop and where buses stop. */
const STOP_MARGIN_METRES = 50;

/**
 * What a bus has left to its destination, starting at the bus. Returns null if that
 * is not known: a variant newer than the timetable, or a bus away from its route.
 */
export function remainingRoute(
  bus: Pick<Bus, 'tripId' | 'latitude' | 'longitude' | 'nextStopId'>,
): Route | null {
  const route = routeOf(variantOf(bus.tripId));
  if (!route) return null;

  // Some routes use the same street twice. The next stop tells which time it is.
  const next = route.stops.findIndex(({ id }) => id === bus.nextStopId);
  const known = next !== -1;
  const from = known ? (route.stops[next - 1]?.metres ?? 0) - STOP_MARGIN_METRES : 0;
  const to = known ? (route.stops[next + 1]?.metres ?? Infinity) + STOP_MARGIN_METRES : Infinity;

  const east = 111_320 * Math.cos((route.path[0].latitude * Math.PI) / 180);
  let start = 0;
  let nearest = { distance: Infinity, metres: 0, leg: 0, point: route.path[0] };
  for (let i = 1; i < route.path.length; i += 1) {
    const [a, b] = [route.path[i - 1], route.path[i]];
    const dx = (b.longitude - a.longitude) * east;
    const dy = (b.latitude - a.latitude) * 111_320;
    const px = (bus.longitude - a.longitude) * east;
    const py = (bus.latitude - a.latitude) * 111_320;
    const length = Math.hypot(dx, dy);
    const along = length && Math.min(1, Math.max(0, (px * dx + py * dy) / length ** 2));
    const metres = start + along * length;
    const distance = Math.hypot(px - along * dx, py - along * dy);
    if (distance < nearest.distance && metres >= from && metres <= to) {
      const point = {
        latitude: a.latitude + along * (b.latitude - a.latitude),
        longitude: a.longitude + along * (b.longitude - a.longitude),
      };
      nearest = { distance, metres, leg: i, point };
    }
    start += length;
  }
  if (nearest.distance > OFF_ROUTE_METRES) return null;

  return {
    path: [nearest.point, ...route.path.slice(nearest.leg)],
    stops: route.stops.filter(({ metres }) => metres >= nearest.metres - STOP_MARGIN_METRES),
  };
}
