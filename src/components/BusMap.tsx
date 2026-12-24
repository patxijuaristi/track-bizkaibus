import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import { formatTime } from '../i18n/messages';
import { tripInfo } from '../lines/direction';
import { BIZKAIA, regionFor } from '../map/region';
import { directionColors } from './directionColors';

type Props = {
  line: string | null;
  buses: Bus[];
  busTitle: (id: string) => string;
  /** Height covered by the panel over the map, to keep Google's logo visible. */
  bottomInset: number;
};

export function BusMap({ line, buses, busTitle, bottomInset }: Props) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const framedLine = useRef<string | null>(null);

  // Same object between renders, because the map moves its camera on every change.
  const padding = useMemo(
    () => ({ top: 0, right: 0, bottom: bottomInset, left: 0 }),
    [bottomInset],
  );

  // Frame the buses once per chosen line, so refreshes don't undo the user's zoom.
  useEffect(() => {
    if (!ready || framedLine.current === line) return;
    const region = regionFor(buses);
    if (!region) return;
    framedLine.current = line;
    // No animation (0 ms): a change of mapPadding would cancel it halfway.
    map.current?.animateToRegion(region, 0);
  }, [ready, line, buses]);

  return (
    <MapView
      ref={map}
      provider={PROVIDER_GOOGLE}
      style={styles.map}
      initialRegion={BIZKAIA}
      mapPadding={padding}
      onMapReady={() => setReady(true)}
      rotateEnabled={false}
      pitchEnabled={false}
      toolbarEnabled={false}
    >
      {buses.map((bus) => {
        const trip = tripInfo(bus.tripId);
        const direction = trip?.direction ?? 'unknown';
        return (
          <Marker
            // A bus that turns round gets a new marker with the other colour.
            key={`${bus.id}-${direction}`}
            coordinate={{ latitude: bus.latitude, longitude: bus.longitude }}
            title={trip ? `→ ${trip.destination}` : busTitle(bus.id)}
            description={[trip && busTitle(bus.id), formatTime(bus.recordedAt)]
              .filter(Boolean)
              .join(' · ')}
            pinColor={directionColors[direction]}
          />
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({ map: StyleSheet.absoluteFill });
