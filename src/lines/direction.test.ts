import type { Bus } from '../feed/parseVehiclePositions';
import { countByDirection, tripInfo } from './direction';

it('finds the direction and destination from the route variant', () => {
  expect(tripInfo('trp_A3411_805_OP9LNBNV_55800_O9LBV3411_341101_11')).toEqual({
    direction: 0,
    origin: 'BILBAO',
    destination: 'GETXO (Azkorri)',
  });
  expect(tripInfo('trp_A3411_806_OP9LNBNV_59100_O9LBV3411_341101_12')?.direction).toBe(1);
});

it('knows buses that start midway', () => {
  expect(tripInfo('trp_A3916_1171_X')?.origin).toBe('MARKINA-XEMEIN');
});

it.each(['trp_A3411_99999_X', 'other', ''])('returns null for %j', (tripId) => {
  expect(tripInfo(tripId)).toBeNull();
});

it('counts the buses in each direction', () => {
  const buses = ['trp_A3411_805_X', 'trp_A3411_803_X', 'trp_A3411_804_X', 'other'].map(
    (tripId) => ({ tripId }) as Bus,
  );
  expect(countByDirection(buses)).toEqual({ 0: 2, 1: 1, unknown: 1 });
});
