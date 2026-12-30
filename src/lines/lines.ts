import type { Bus } from '../feed/parseVehiclePositions';
import data from './lines.json';

export type Line = {
  code: string;
  name: string;
  /** Where most buses start and end in direction 0 and in direction 1. */
  origins: string[];
  destinations: string[];
};
export type LineStatus = Line & { busCount: number };

/** Lets long names break after a hyphen or slash instead of in the middle of a word. */
export const wrappable = (name: string) => name.replace(/[-/](?=\S)/g, '$&\u200b');

/** Every known line plus any unknown one that has buses running, by code. */
export function linesWithBusCount(buses: Bus[], known: Line[] = data): LineStatus[] {
  const counts = new Map<string, number>();
  for (const { line } of buses) counts.set(line, (counts.get(line) ?? 0) + 1);

  const knownCodes = new Set(known.map((line) => line.code));
  const unknown = [...counts.keys()]
    .filter((code) => !knownCodes.has(code))
    .map((code) => ({ code, name: '', origins: [], destinations: [] }));

  return [...known, ...unknown]
    .map((line) => ({ ...line, busCount: counts.get(line.code) ?? 0 }))
    .sort((a, b) => (a.code < b.code ? -1 : 1));
}
