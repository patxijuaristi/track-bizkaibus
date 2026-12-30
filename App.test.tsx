import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import App from './App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('./src/components/LoadingScreen', () => {
  const { useEffect } = require('react');
  return {
    LoadingScreen: ({ done, onFinished }: any) => {
      useEffect(() => {
        if (done) onFinished();
      }, [done]);
      return null;
    },
  };
});
const mockAnimateToRegion = jest.fn();
jest.mock('react-native-maps', () => {
  const { useEffect, useImperativeHandle } = require('react');
  const { Text, View } = require('react-native');
  const MapView = ({ ref, onMapReady, children }: any) => {
    useImperativeHandle(ref, () => ({ animateToRegion: mockAnimateToRegion }));
    useEffect(() => onMapReady(), []);
    return <View>{children}</View>;
  };
  const Marker = ({ accessibilityLabel, zIndex, onPress }: any) => (
    <Text onPress={onPress}>{`${accessibilityLabel}${zIndex ? ' *' : ''}`}</Text>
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

it('opens the selector the first time, then shows and remembers the line', async () => {
  await render(<App />);
  expect(await screen.findByText('Con autobuses ahora')).toBeTruthy();
  expect(screen.queryByText(/Autobús 1111/)).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Busca por número o destino'), '3411');
  expect(screen.queryByText('A0651')).toBeNull();
  await fireEvent.press(screen.getByText('A3411'));

  expect(screen.queryByText('Con autobuses ahora')).toBeNull();
  expect(screen.getByText(/Autobús 1111/)).toBeTruthy();
  expect(screen.queryByText(/Autobús 2222/)).toBeNull();
  expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem('recentLines')).toBe('["A3411"]');
});

it('shows only one direction when its destination is pressed', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);

  await fireEvent.press(await screen.findByLabelText('GETXO → BILBAO, 1 bus'));
  expect(screen.getByText(/Autobús 3333/)).toBeTruthy();
  expect(screen.queryByText(/Autobús 1111/)).toBeNull();
  expect(screen.queryByText(/Autobús 4444/)).toBeNull();

  await fireEvent.press(screen.getByLabelText('GETXO → BILBAO, 1 bus'));
  expect(screen.getByText(/Autobús 1111/)).toBeTruthy();
});

it('frames the buses again on request', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Ver todos los autobuses'));
  expect(mockAnimateToRegion).toHaveBeenCalledTimes(2);
});

it('ignores damaged preferences', async () => {
  await AsyncStorage.setItem('recentLines', 'broken');
  await render(<App />);
  expect(await screen.findByText('Con autobuses ahora')).toBeTruthy();
});

it('shows where each bus is going and how many go each way', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);

  expect(await screen.findByText('Autobús 1111, BILBAO → GETXO (Azkorri)')).toBeTruthy();
  expect(screen.getByText('Autobús 3333, GETXO → BILBAO')).toBeTruthy();
  expect(screen.getByText('Autobús 4444')).toBeTruthy();

  expect(screen.getByLabelText('BILBAO → GETXO, 1 bus')).toBeTruthy();
  expect(screen.getByLabelText('GETXO → BILBAO, 1 bus')).toBeTruthy();
  expect(screen.getByText('Sentido desconocido: 1 bus')).toBeTruthy();
});

it('shows the details of the bus that is pressed', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  await fireEvent.press(await screen.findByText('Autobús 3333, GETXO → BILBAO'));

  expect(screen.getByText('Autobús 3333, GETXO → BILBAO *')).toBeTruthy();
  expect(screen.getByText(/^Posición de las/)).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Cerrar'));
  expect(screen.queryByText(/^Posición de las/)).toBeNull();
  expect(screen.getByLabelText('GETXO → BILBAO, 1 bus')).toBeTruthy();
});

it('marks favourite lines, remembers them and lists them first', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  const app = await render(<App />);
  await fireEvent.press(await screen.findByLabelText(/^Cambiar de línea/));
  expect(screen.queryByText('Favoritas')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Añadir A0651 a favoritas'));
  expect(screen.getByLabelText('Quitar A0651 de favoritas')).toBeTruthy();
  expect(await AsyncStorage.getItem('favoriteLines')).toBe('["A0651"]');
  await app.unmount();

  await render(<App />);
  await fireEvent.press(await screen.findByLabelText(/^Cambiar de línea/));
  expect(screen.getByText('Favoritas')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Quitar A0651 de favoritas'));
  expect(await AsyncStorage.getItem('favoriteLines')).toBe('[]');
});

it('keeps the favourites when the recent lines are damaged', async () => {
  await AsyncStorage.setItem('recentLines', 'broken');
  await AsyncStorage.setItem('favoriteLines', '["A0651"]');
  await render(<App />);
  expect(await screen.findByLabelText('Quitar A0651 de favoritas')).toBeTruthy();
});

it('restores the line and says when it has no buses', async () => {
  await AsyncStorage.setItem('recentLines', '["A3115"]');
  await render(<App />);
  expect(await screen.findByText('Ahora no hay autobuses de la línea A3115')).toBeTruthy();
});

it('switches to Basque and remembers it', async () => {
  await AsyncStorage.setItem('recentLines', '["A3115"]');
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Euskara'));
  expect(await screen.findByText('Une honetan ez dago A3115 lineako autobusik')).toBeTruthy();
  expect(await AsyncStorage.getItem('language')).toBe('eu');
});

it('shows a connection error and recovers on retry', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await AsyncStorage.setItem('recentLines', '["A3115"]');
  await render(<App />);
  await fireEvent.press(await screen.findByText('Reintentar'));
  expect(await screen.findByText(/^Posiciones de las/)).toBeTruthy();
  expect(screen.queryByText('Reintentar')).toBeNull();
});

it('survives losing the connection while buses are shown', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  await screen.findByText(/^Posiciones de las/);

  fetchMock.mockRejectedValue(new Error('offline'));
  // Coming back to the app loads the positions again.
  await act(async () => {
    for (const [event, listener] of listen.mock.calls) {
      if (event !== 'change') continue;
      listener('background');
      listener('active');
    }
  });
  listen.mockRestore();
  expect(await screen.findByText('Reintentar')).toBeTruthy();
  expect(screen.getByText(/Autobús 1111/)).toBeTruthy();
});
