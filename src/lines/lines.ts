import type { Bus } from '../feed/parseVehiclePositions';
import data from './lines.json';

export type Line = {
  code: string;
  name: string;
  /** Main destination of direction 0 and of direction 1. */
  destinations: string[];
};
export type LineStatus = Line & { busCount: number };

/** Every known line plus any unknown one that has buses running, by code. */
export function linesWithBusCount(buses: Bus[], known: Line[] = data): LineStatus[] {
  const counts = new Map<string, number>();
  for (const { line } of buses) counts.set(line, (counts.get(line) ?? 0) + 1);

  const knownCodes = new Set(known.map((line) => line.code));
  const unknown = [...counts.keys()]
    .filter((code) => !knownCodes.has(code))
    .map((code) => ({ code, name: '', destinations: [] }));

  return [...known, ...unknown]
    .map((line) => ({ ...line, busCount: counts.get(line.code) ?? 0 }))
    .sort((a, b) => (a.code < b.code ? -1 : 1));
}
