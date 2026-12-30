import { useMemo } from 'react';
import { Marker, Polyline } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import { remainingRoute } from '../lines/route';
import { colors } from './theme';

const CENTER = { x: 0.5, y: 0.5 };

/** Path and stops that the bus has left to its destination. */
export function RouteLayer({ bus, color }: { bus: Bus; color: string }) {
  const route = useMemo(() => remainingRoute(bus), [bus]);
  if (!route) return null;

  return (
    <>
      <Polyline
        coordinates={route.path}
        strokeColor={colors.background}
        strokeWidth={10}
        zIndex={0}
      />
      <Polyline coordinates={route.path} strokeColor={color} strokeWidth={6} zIndex={1} />
      {route.stops.map((stop) => (
        <Marker
          key={`${stop.id} ${stop.metres}`}
          coordinate={stop}
          image={require('../../assets/markers/stop.png')}
          anchor={CENTER}
          title={stop.name}
          accessibilityLabel={stop.name}
        />
      ))}
    </>
  );
}
