import type { Bus } from '../feed/parseVehiclePositions';
import variants from './variants.json';

export type Direction = 0 | 1;
export type Trip = { direction: Direction; origin: string; destination: string };

const known = variants as Record<string, Trip | undefined>;

/** Trip ids start with `trp_<line>_<variant>_`; this returns `<line>_<variant>`. */
export const variantOf = (tripId: string) => /^trp_([A-Z]\d+_\d+)_/.exec(tripId)?.[1] ?? null;

/**
 * Each variant always runs in one direction between the same two places. Returns null
 * for variants newer than the bundled timetable.
 */
export function tripInfo(tripId: string): Trip | null {
  const variant = variantOf(tripId);
  return (variant && known[variant]) || null;
}

export const routeName = (origin: string, destination: string) => `${origin} → ${destination}`;

export function countByDirection(buses: Bus[]) {
  const counts = { 0: 0, 1: 0, unknown: 0 };
  for (const bus of buses) counts[tripInfo(bus.tripId)?.direction ?? 'unknown'] += 1;
  return counts;
}
