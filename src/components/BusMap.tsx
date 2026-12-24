import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import { formatTime } from '../i18n/messages';
import { tripInfo } from '../lines/direction';
import { BIZKAIA, regionFor } from '../map/region';
import { colors, directionColors } from './theme';

type Props = {
  line: string | null;
  buses: Bus[];
  busTitle: (id: string) => string;
  showAllLabel: string;
  /** Height covered by the panel over the map, to keep Google's logo visible. */
  bottomInset: number;
};

export function BusMap({ line, buses, busTitle, showAllLabel, bottomInset }: Props) {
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

  const showAll = () => {
    const region = regionFor(buses);
    if (region) map.current?.animateToRegion(region, 400);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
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
      {buses.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={showAllLabel}
          onPress={showAll}
          style={({ pressed }) => [
            styles.showAll,
            { bottom: bottomInset + 16 },
            pressed && styles.pressed,
          ]}
        >
          <Image source={require('../../assets/ui/locate.png')} style={styles.icon} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  map: StyleSheet.absoluteFill,
  showAll: {
    position: 'absolute',
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    elevation: 4,
  },
  pressed: { backgroundColor: colors.brandLight },
  icon: { width: 26, height: 26, tintColor: colors.brand },
});
