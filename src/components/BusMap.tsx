import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import { routeName, tripInfo } from '../lines/direction';
import { mapStyle } from '../map/mapStyle';
import { BIZKAIA, regionFor } from '../map/region';
import { colors, directionStyles } from './theme';

type Props = {
  line: string | null;
  buses: Bus[];
  selectedId: string | null;
  onSelectBus: (id: string | null) => void;
  busTitle: (id: string) => string;
  showAllLabel: string;
  /** Heights covered by the cards over the map; 0 until they are measured. */
  topInset: number;
  bottomInset: number;
};

const TIP = { x: 0.5, y: 1 };

export function BusMap(props: Props) {
  const { line, buses, selectedId, onSelectBus, busTitle, showAllLabel, topInset, bottomInset } =
    props;
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const framed = useRef<string | null>(null);

  // Same object between renders, because the map moves its camera on every change.
  // It also keeps Google's logo out from under the panel, as its terms require.
  const padding = useMemo(
    () => ({ top: topInset, right: 0, bottom: bottomInset, left: 0 }),
    [topInset, bottomInset],
  );

  // Frame the buses once per chosen line, so refreshes don't undo the user's zoom,
  // and again when the space left by the cards is first known.
  const measured = topInset > 0 && bottomInset > 0;
  useEffect(() => {
    const target = `${line} ${measured}`;
    if (!ready || framed.current === target) return;
    const region = regionFor(buses);
    if (!region) return;
    framed.current = target;
    // No animation (0 ms): a change of mapPadding would cancel it halfway.
    map.current?.animateToRegion(region, 0);
  }, [ready, line, buses, measured]);

  const showAll = () => {
    const region = regionFor(buses);
    if (region) map.current?.animateToRegion(region, 400);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        customMapStyle={mapStyle}
        userInterfaceStyle="dark"
        initialRegion={BIZKAIA}
        mapPadding={padding}
        onMapReady={() => setReady(true)}
        onPress={(event) => {
          // Pressing a marker is also reported as a press on the map.
          if (event.nativeEvent.action !== 'marker-press') onSelectBus(null);
        }}
        moveOnMarkerPress={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
      >
        {buses.map((bus) => {
          const trip = tripInfo(bus.tripId);
          const direction = trip?.direction ?? 'unknown';
          const selected = bus.id === selectedId;
          const style = directionStyles[direction];
          return (
            <Marker
              // The same marker when the picture changes: a new one would show Google's
              // red pin until its picture loads.
              key={bus.id}
              coordinate={{ latitude: bus.latitude, longitude: bus.longitude }}
              image={selected ? style.selectedMarker : style.marker}
              anchor={TIP}
              zIndex={selected ? 1 : 0}
              accessibilityLabel={[busTitle(bus.id), trip && routeName(trip.origin, trip.destination)]
                .filter(Boolean)
                .join(', ')}
              onPress={() => onSelectBus(bus.id)}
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
            { bottom: bottomInset + 14 },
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
  showAll: {
    position: 'absolute',
    right: 14,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    elevation: 8,
  },
  pressed: { opacity: 0.8 },
  icon: { width: 28, height: 28, tintColor: colors.onAccent },
});
