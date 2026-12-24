import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import { formatTime } from '../i18n/messages';
import { BIZKAIA, regionFor } from '../map/region';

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

  // Frame the buses once per chosen line, so refreshes don't undo the user's zoom.
  useEffect(() => {
    if (!ready || framedLine.current === line) return;
    const region = regionFor(buses);
    if (!region) return;
    framedLine.current = line;
    map.current?.animateToRegion(region);
  }, [ready, line, buses]);

  return (
    <MapView
      ref={map}
      provider={PROVIDER_GOOGLE}
      style={styles.map}
      initialRegion={BIZKAIA}
      mapPadding={{ top: 0, right: 0, bottom: bottomInset, left: 0 }}
      onMapReady={() => setReady(true)}
      rotateEnabled={false}
      pitchEnabled={false}
      toolbarEnabled={false}
    >
      {buses.map((bus) => (
        <Marker
          key={bus.id}
          coordinate={{ latitude: bus.latitude, longitude: bus.longitude }}
          title={busTitle(bus.id)}
          description={`${bus.line} · ${formatTime(bus.recordedAt)}`}
          pinColor="green"
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({ map: StyleSheet.absoluteFill });
