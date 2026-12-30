import type { Point } from '../map/region';
import { decodePath, remainingRoute, routeOf } from './route';
import variants from './variants.json';

it("decodes Google's documented example", () => {
  expect(decodePath('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
    { latitude: 38.5, longitude: -120.2 },
    { latitude: 40.7, longitude: -120.95 },
    { latitude: 43.252, longitude: -126.453 },
  ]);
});

const EAST = 111_320 * Math.cos((43.2 * Math.PI) / 180);

function metresToPath(point: Point, path: Point[]) {
  let nearest = Infinity;
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    const [dx, dy] = [(b.longitude - a.longitude) * EAST, (b.latitude - a.latitude) * 111_320];
    const [px, py] = [
      (point.longitude - a.longitude) * EAST,
      (point.latitude - a.latitude) * 111_320,
    ];
    const squared = dx * dx + dy * dy;
    const along = squared && Math.min(1, Math.max(0, (px * dx + py * dy) / squared));
    nearest = Math.min(nearest, Math.hypot(px - along * dx, py - along * dy));
  }
  return nearest;
}

it('has a path that passes by its stops for every known variant', () => {
  const wrong: string[] = [];
  for (const variant of Object.keys(variants)) {
    const route = routeOf(variant);
    if (!route || route.path.length < 2 || route.stops.length < 2) {
      wrong.push(variant);
      continue;
    }
    for (const stop of route.stops) {
      const metres = metresToPath(stop, route.path);
      if (!(metres < 100)) wrong.push(`${variant} ${stop.name} ${Math.round(metres)} m`);
    }
  }
  expect(wrong).toEqual([]);
});

it('returns null for unknown variants', () => {
  expect(routeOf('A3411_99999')).toBeNull();
  expect(routeOf(null)).toBeNull();
});

describe('remainingRoute', () => {
  const tripId = 'trp_A3411_805_X';
  const full = routeOf('A3411_805')!;
  const [first, second] = full.stops;
  const last = full.stops[full.stops.length - 1];
  const at = (stop: Point & { id: number }) => ({
    tripId,
    latitude: stop.latitude,
    longitude: stop.longitude,
    nextStopId: stop.id,
  });

  it('starts at the bus and ends at the destination', () => {
    const middle = full.stops[20];
    const left = remainingRoute(at(middle))!;
    expect(left.stops).toEqual(full.stops.slice(20));
    expect(metresToPath(middle, left.path.slice(0, 2))).toBeLessThan(100);
    expect(left.path[left.path.length - 1]).toEqual(full.path[full.path.length - 1]);
    expect(metresToPath(first, left.path)).toBeGreaterThan(1000);
  });

  it('has the whole route at the start and almost nothing at the end', () => {
    expect(remainingRoute(at(first))!.stops).toHaveLength(full.stops.length);
    expect(remainingRoute(at(last))!.stops).toEqual([last]);
  });

  it('works without knowing the next stop', () => {
    expect(remainingRoute({ ...at(second), nextStopId: null })!.stops[0]).toEqual(second);
  });

  it('uses the next stop when the route passes twice by the same place', () => {
    // Every stop of every route must be placed where it is in the order of the route.
    for (const variant of Object.keys(variants)) {
      const { stops } = routeOf(variant)!;
      stops.forEach((stop, i) => {
        const left = remainingRoute({ ...at(stop), tripId: `trp_${variant}_X` });
        const passed = stops.length - (left?.stops.length ?? 0);
        // Stops closer than 50 m to each other can count as not passed yet.
        if (!left || passed > i || stop.metres - stops[passed].metres > 400) {
          throw new Error(`${variant}: ${stop.name} is ${i}, but ${passed} are passed`);
        }
      });
    }
  });

  it('returns null away from the route or for an unknown variant', () => {
    expect(remainingRoute({ ...at(second), latitude: 43 })).toBeNull();
    expect(remainingRoute({ ...at(second), tripId: 'trp_A3411_99999_X' })).toBeNull();
  });
});
