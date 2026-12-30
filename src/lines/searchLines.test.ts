import type { LineStatus } from './lines';
import { groupLines, searchLines } from './searchLines';

const line = (code: string, name: string, busCount = 0, destinations: string[] = []): LineStatus => ({
  code,
  name,
  origins: [],
  destinations,
  busCount,
});

const LINES = [
  line('A0651', 'BILBAO-BALMASEDA', 6),
  line('A2162', 'Andramari/Santa María Getxo - UPV/EHU'),
  line('A3411', 'BILBAO-GETXO', 2, ['AZKORRI', 'BILBAO']),
];
const codes = (lines: LineStatus[]) => lines.map(({ code }) => code);

it.each([
  ['', ['A0651', 'A2162', 'A3411']],
  ['3411', ['A3411']],
  ['getxo', ['A2162', 'A3411']],
  ['  Bilbao getxo ', ['A3411']],
  ['maria', ['A2162']],
  ['azkorri', ['A3411']],
  ['zzz', []],
])('searches %j', (query, expected) => {
  expect(codes(searchLines(LINES, query))).toEqual(expected);
});

it('puts favourite and then recent lines first, without repeating them', () => {
  const groups = groupLines(LINES, ['A3411', 'A0651'], ['A2162', 'A0651', 'A9999']);
  expect(codes(groups.favorite)).toEqual(['A0651', 'A3411']);
  expect(codes(groups.recent)).toEqual(['A2162']);
  expect(groups.running).toEqual([]);
});

it('keeps recent lines in order', () => {
  const groups = groupLines(LINES, [], ['A2162', 'A0651', 'A9999']);
  expect(codes(groups.recent)).toEqual(['A2162', 'A0651']);
  expect(codes(groups.running)).toEqual(['A3411']);
  expect(groups.idle).toEqual([]);
});
