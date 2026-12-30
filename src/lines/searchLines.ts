import type { LineStatus } from './lines';

export type LineGroups = Record<'favorite' | 'recent' | 'running' | 'idle', LineStatus[]>;

const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Lines that contain every word of the query in their code, name or destinations. */
export function searchLines(lines: LineStatus[], query: string): LineStatus[] {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return lines;
  return lines.filter((line) => {
    const text = simplify([line.code, line.name, ...line.destinations].join(' '));
    return words.every((word) => text.includes(word));
  });
}

/** Favourites first, then recent lines and the ones with buses. No line appears twice. */
export function groupLines(
  lines: LineStatus[],
  favoriteCodes: string[],
  recentCodes: string[],
): LineGroups {
  const recent = recentCodes
    .filter((code) => !favoriteCodes.includes(code))
    .map((code) => lines.find((line) => line.code === code))
    .filter((line) => line !== undefined);
  const others = lines.filter(
    ({ code }) => !favoriteCodes.includes(code) && !recentCodes.includes(code),
  );
  return {
    favorite: lines.filter(({ code }) => favoriteCodes.includes(code)),
    recent,
    running: others.filter((line) => line.busCount > 0),
    idle: others.filter((line) => line.busCount === 0),
  };
}
