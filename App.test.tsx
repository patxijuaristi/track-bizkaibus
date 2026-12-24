import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
const mockAnimateToRegion = jest.fn();
jest.mock('react-native-maps', () => {
  const { useEffect, useImperativeHandle } = require('react');
  const { Text, View } = require('react-native');
  const MapView = ({ ref, onMapReady, children }: any) => {
    useImperativeHandle(ref, () => ({ animateToRegion: mockAnimateToRegion }));
    useEffect(() => onMapReady(), []);
    return <View>{children}</View>;
  };
  const Marker = ({ title, description, pinColor }: any) => (
    <Text>{`${pinColor} ${title} ${description}`}</Text>
  );
  return { __esModule: true, default: MapView, Marker, PROVIDER_GOOGLE: 'google' };
});

const activity = (variant: string, id: string) => {
  const time = new Date().toISOString();
  return `<VehicleActivity><MonitoredVehicleJourney><VehicleLocation><Longitude>-3</Longitude><Latitude>43.3</Latitude></VehicleLocation><LocationRecordedAtTime>${time}</LocationRecordedAtTime><VehicleJourneyRef>trp_${variant}_X</VehicleJourneyRef><VehicleRef>${id}</VehicleRef></MonitoredVehicleJourney></VehicleActivity>`;
};
const feed = () =>
  `<Siri><ServiceDelivery><VehicleMonitoringDelivery>${activity('A3411_805', '1111')}${activity('A3411_804', '3333')}${activity('A3411_99999', '4444')}${activity('A0651_737', '2222')}</VehicleMonitoringDelivery></ServiceDelivery></Siri>`;

const originalFetch = global.fetch;
const fetchMock = jest.fn();

beforeEach(async () => {
  await AsyncStorage.clear();
  mockAnimateToRegion.mockClear();
  fetchMock.mockReset().mockImplementation(async () => ({
    status: 200,
    ok: true,
    headers: { get: () => null },
    text: async () => feed(),
  }));
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  global.fetch = originalFetch;
});

it('shows only the buses of the chosen line and remembers it', async () => {
  await render(<App />);
  expect(await screen.findByText(/^Posiciones de las/)).toBeTruthy();
  expect(screen.queryByText(/Autobús 1111/)).toBeNull();

  await fireEvent(screen.getByLabelText('Línea'), 'valueChange', 'A3411');

  expect(screen.getByText(/Autobús 1111/)).toBeTruthy();
  expect(screen.queryByText(/Autobús 2222/)).toBeNull();
  expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem('line')).toBe('A3411');
});

it('shows each direction in its own colour, with a legend', async () => {
  await AsyncStorage.setItem('line', 'A3411');
  await render(<App />);

  expect(await screen.findByText(/^#007fff → GETXO \(Azkorri\) Autobús 1111 · /)).toBeTruthy();
  expect(screen.getByText(/^#ff8000 → BILBAO Autobús 3333 · /)).toBeTruthy();
  expect(screen.getByText(/^#aa00ff Autobús 4444 /)).toBeTruthy();

  expect(screen.getByText('→ GETXO (1)')).toBeTruthy();
  expect(screen.getByText('→ BILBAO (1)')).toBeTruthy();
  expect(screen.getByText('Sentido desconocido (1)')).toBeTruthy();
});

it('restores the line and says when it has no buses', async () => {
  await AsyncStorage.setItem('line', 'A3115');
  await render(<App />);
  expect(await screen.findByText('Ahora no hay autobuses de la línea A3115')).toBeTruthy();
});

it('switches to Basque and remembers it', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Euskara'));
  expect(await screen.findByText('Aukeratu linea bat')).toBeTruthy();
  expect(await AsyncStorage.getItem('language')).toBe('eu');
});

it('shows a connection error and recovers on retry', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await render(<App />);
  await fireEvent.press(await screen.findByText('Reintentar'));
  expect(await screen.findByText(/^Posiciones de las/)).toBeTruthy();
  expect(screen.queryByText('Reintentar')).toBeNull();
});
