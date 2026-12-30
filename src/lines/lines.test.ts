import type { Bus } from '../feed/parseVehiclePositions';
import { linesWithBusCount, wrappable } from './lines';

const bus = (line: string) => ({ line }) as Bus;

it('counts buses, keeps idle lines and adds unknown ones in order', () => {
  const known = [
    { code: 'A0651', name: 'BILBAO-BALMASEDA', origins: ['Y', 'X'], destinations: ['X', 'Y'] },
    { code: 'A3411', name: 'LINE', origins: ['Y', 'X'], destinations: ['X', 'Y'] },
  ];
  expect(linesWithBusCount([bus('A3411'), bus('A3411'), bus('A2000')], known)).toEqual([
    { code: 'A0651', name: 'BILBAO-BALMASEDA', origins: ['Y', 'X'], destinations: ['X', 'Y'], busCount: 0 },
    { code: 'A2000', name: '', origins: [], destinations: [], busCount: 1 },
    { code: 'A3411', name: 'LINE', origins: ['Y', 'X'], destinations: ['X', 'Y'], busCount: 2 },
  ]);
});

it('lets names break only after hyphens and slashes', () => {
  expect(wrappable('BILBAO-Areeta/Las Arenas - X').split('\u200b')).toEqual([
    'BILBAO-',
    'Areeta/',
    'Las Arenas - X',
  ]);
});

it('ships the official line list', () => {
  expect(linesWithBusCount([])).toContainEqual({
    code: 'A0651',
    name: 'BILBAO-BALMASEDA',
    origins: ['BILBAO', 'BALMASEDA'],
    destinations: ['BALMASEDA', 'BILBAO'],
    busCount: 0,
  });
});
