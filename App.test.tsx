import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Alert, AppState, Linking, ToastAndroid } from 'react-native';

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
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 43.1, longitude: -2.8 } })),
}));
const mockAnimateToRegion = jest.fn();
jest.mock('react-native-maps', () => {
  const { useEffect, useImperativeHandle } = require('react');
  const { Text, View } = require('react-native');
  const MapView = ({ ref, onMapReady, showsUserLocation, children }: any) => {
    useImperativeHandle(ref, () => ({ animateToRegion: mockAnimateToRegion }));
    useEffect(() => onMapReady(), []);
    return (
      <View>
        {showsUserLocation && <Text>my location</Text>}
        {children}
      </View>
    );
  };
  const Marker = ({ accessibilityLabel, zIndex, onPress }: any) => (
    <Text onPress={onPress}>{`${accessibilityLabel}${zIndex > 1 ? ' *' : ''}`}</Text>
  );
  const Polyline = ({ strokeColor }: any) => <Text>{`path ${strokeColor}`}</Text>;
  return { __esModule: true, default: MapView, Marker, Polyline, PROVIDER_GOOGLE: 'google' };
});

const activity = (variant: string, id: string, longitude = -3, latitude = 43.3) => {
  const time = new Date().toISOString();
  return `<VehicleActivity><MonitoredVehicleJourney><VehicleLocation><Longitude>${longitude}</Longitude><Latitude>${latitude}</Latitude></VehicleLocation><LocationRecordedAtTime>${time}</LocationRecordedAtTime><VehicleJourneyRef>trp_${variant}_X</VehicleJourneyRef><VehicleRef>${id}</VehicleRef></MonitoredVehicleJourney></VehicleActivity>`;
};
const feed = () =>
  `<Siri><ServiceDelivery><VehicleMonitoringDelivery>${activity('A3411_805', '1111', -3.00439, 43.31852)}${activity('A3411_804', '3333', -2.97356, 43.29592)}${activity('A3411_99999', '4444')}${activity('A0651_737', '2222')}</VehicleMonitoringDelivery></ServiceDelivery></Siri>`;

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
  const listen = jest.mocked(AppState.addEventListener);
  listen.mockClear();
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
  expect(await screen.findByText('Reintentar')).toBeTruthy();
  expect(screen.getByText(/Autobús 1111/)).toBeTruthy();
});

it('draws the route in the colour of its direction only while a bus is selected', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  const bus = await screen.findByText('Autobús 3333, GETXO → BILBAO');
  expect(screen.queryByText(/^path/)).toBeNull();
  expect(screen.queryByText('ANDRA MARI')).toBeNull();

  await fireEvent.press(bus);
  expect(screen.getByText('path #ffa733')).toBeTruthy();
  // Only what is left: it has passed Andra Mari and is going to San Pedro.
  expect(screen.getByText('SAN PEDRO PLAZA')).toBeTruthy();
  expect(screen.queryByText('ANDRA MARI')).toBeNull();

  await fireEvent.press(screen.getByText(/^Autobús 1111/));
  expect(screen.getByText('path #38d6f5')).toBeTruthy();
  expect(screen.queryByText('path #ffa733')).toBeNull();

  // Newer than the timetable: no route to draw.
  await fireEvent.press(screen.getByText('Autobús 4444'));
  expect(screen.queryByText(/^path/)).toBeNull();
});

it('asks for the location only when its button is pressed', async () => {
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  const button = await screen.findByLabelText('Ver mi ubicación');
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  expect(screen.queryByText('my location')).toBeNull();

  await fireEvent.press(button);
  expect(await screen.findByText('my location')).toBeTruthy();
  expect(mockAnimateToRegion).toHaveBeenLastCalledWith(
    expect.objectContaining({ latitude: 43.1, longitude: -2.8 }),
    400,
  );

  // With a bus selected, both are framed. The bus is at 43.296, -2.974.
  await fireEvent.press(screen.getByText(/^Autobús 3333/));
  await fireEvent.press(screen.getByLabelText('Ver mi ubicación'));
  const [region] = mockAnimateToRegion.mock.lastCall;
  expect(region.latitude).toBeCloseTo(43.198);
  expect(region.longitude).toBeCloseTo(-2.887);
});

it.each([
  [{ granted: false }, null, /^Sin permiso de ubicación/],
  [{ granted: true }, new Error('location is off'), /^No se ha encontrado tu ubicación/],
])('explains why there is no location: %j %s', async (permission, failure, message) => {
  const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce(permission as never);
  if (failure) jest.mocked(Location.getCurrentPositionAsync).mockRejectedValueOnce(failure);
  await AsyncStorage.setItem('recentLines', '["A3411"]');
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Ver mi ubicación'));
  await screen.findByLabelText('Ver mi ubicación');
  expect(toast).toHaveBeenCalledWith(expect.stringMatching(message), ToastAndroid.LONG);
  expect(screen.queryByText('my location')).toBeNull();
  toast.mockRestore();
});

it('names the data source and links to the privacy policy', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const open = jest.spyOn(Linking, 'openURL').mockImplementation(async () => {});
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Sobre la app'));
  const [, message, buttons] = alert.mock.lastCall!;
  expect(message).toMatch(/App no oficial.*Consorcio de Transportes de Bizkaia.*CC BY 4\.0/s);
  buttons!.find(({ text }) => text === 'Política de privacidad')!.onPress!();
  expect(open).toHaveBeenCalledWith('https://juaristech.com/politica-de-privacidad');
  alert.mockRestore();
  open.mockRestore();
});
