import { regionFor } from './region';

it('has no region without points', () => {
  expect(regionFor([])).toBeNull();
});

it('centres one bus without zooming in all the way', () => {
  expect(regionFor([{ latitude: 43.3, longitude: -3 }])).toEqual({
    latitude: 43.3,
    longitude: -3,
    latitudeDelta: 0.03,
    longitudeDelta: 0.03,
  });
});

it('contains every bus with some margin', () => {
  const region = regionFor([
    { latitude: 43.2, longitude: -3.1 },
    { latitude: 43.4, longitude: -2.7 },
  ])!;
  expect(region.latitude).toBeCloseTo(43.3);
  expect(region.longitude).toBeCloseTo(-2.9);
  expect(region.latitudeDelta).toBeGreaterThan(0.2);
  expect(region.longitudeDelta).toBeGreaterThan(0.4);
});
