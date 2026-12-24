import type { Bus } from '../feed/parseVehiclePositions';
import { linesWithBusCount } from './lines';

const bus = (line: string) => ({ line }) as Bus;

it('counts buses, keeps idle lines and adds unknown ones in order', () => {
  const known = [
    { code: 'A0651', name: 'BILBAO-BALMASEDA' },
    { code: 'A3411', name: 'LINE' },
  ];
  expect(linesWithBusCount([bus('A3411'), bus('A3411'), bus('A2000')], known)).toEqual([
    { code: 'A0651', name: 'BILBAO-BALMASEDA', busCount: 0 },
    { code: 'A2000', name: '', busCount: 1 },
    { code: 'A3411', name: 'LINE', busCount: 2 },
  ]);
});

it('ships the official line list', () => {
  expect(linesWithBusCount([])).toContainEqual({
    code: 'A0651',
    name: 'BILBAO-BALMASEDA',
    busCount: 0,
  });
});
