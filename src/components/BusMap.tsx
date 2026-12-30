import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, ToastAndroid, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Bus } from '../feed/parseVehiclePositions';
import type { Messages } from '../i18n/messages';
import { routeName, tripInfo } from '../lines/direction';
import { findMyLocation, hasLocationPermission } from '../location/myLocation';
import { mapStyle } from '../map/mapStyle';
import { BIZKAIA, regionFor, type Point } from '../map/region';
import { RouteLayer } from './RouteLayer';
import { colors, directionStyles } from './theme';

type Props = {
  line: string | null;
  buses: Bus[];
  selectedId: string | null;
  onSelectBus: (id: string | null) => void;
  text: Messages;
  /** Heights covered by the cards over the map; 0 until they are measured. */
  topInset: number;
  bottomInset: number;
};

const TIP = { x: 0.5, y: 1 };

export function BusMap(props: Props) {
  const { line, buses, selectedId, onSelectBus, text, topInset, bottomInset } = props;
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [showsMe, setShowsMe] = useState(false);
  const [locating, setLocating] = useState(false);
  const [loads, setLoads] = useState(0);
  const framed = useRef<string | null>(null);

  // Same object between renders, because the map moves its camera on every change.
  // It also keeps Google's logo out from under the panel, as its terms require.
  // One pixel more or less each time the map loads makes it place the logo again: in the
  // installed app it was missing after the first time.
  const padding = useMemo(
    () => ({ top: topInset, right: 0, bottom: bottomInset + (loads % 2), left: 0 }),
    [topInset, bottomInset, loads],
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

  useEffect(() => {
    hasLocationPermission().then((allowed) => allowed && setShowsMe(true));
  }, []);

  const selectedBus = buses.find(({ id }) => id === selectedId);

  const show = (points: Point[]) => {
    const region = regionFor(points);
    if (region) map.current?.animateToRegion(region, 400);
  };

  const showMe = async () => {
    setLocating(true);
    const result = await findMyLocation();
    setLocating(false);
    if (result === 'denied' || result === 'unavailable') {
      const message = result === 'denied' ? text.locationDenied : text.locationUnavailable;
      ToastAndroid.show(message, ToastAndroid.LONG);
      return;
    }
    setShowsMe(true);
    // With a bus selected, show both, to see how far away it is.
    show(selectedBus ? [result, selectedBus] : [result]);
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
        onMapLoaded={() => setLoads((count) => count + 1)}
        onPress={(event) => {
          // Pressing a marker is also reported as a press on the map.
          if (event.nativeEvent.action !== 'marker-press') onSelectBus(null);
        }}
        moveOnMarkerPress={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsUserLocation={showsMe}
        showsMyLocationButton={false}
      >
        {selectedBus && (
          <RouteLayer
            // A new layer for each trip, so that nothing of the previous one is left.
            key={`${selectedBus.id} ${selectedBus.tripId}`}
            bus={selectedBus}
            color={directionStyles[tripInfo(selectedBus.tripId)?.direction ?? 'unknown'].color}
          />
        )}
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
              zIndex={selected ? 2 : 1} // Over the stops.
              accessibilityLabel={[text.bus(bus.id), trip && routeName(trip.origin, trip.destination)]
                .filter(Boolean)
                .join(', ')}
              onPress={() => onSelectBus(bus.id)}
            />
          );
        })}
      </MapView>
      <View style={[styles.buttons, { bottom: bottomInset + 14 }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text.myLocation}
          disabled={locating}
          onPress={showMe}
          style={({ pressed }) => [styles.button, styles.myLocation, pressed && styles.pressed]}
        >
          {locating ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Image
              source={require('../../assets/ui/locate.png')}
              style={[styles.icon, styles.myLocationIcon]}
            />
          )}
        </Pressable>
        {buses.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={text.showAllBuses}
            onPress={() => show(buses)}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Image source={require('../../assets/ui/frame.png')} style={styles.icon} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { position: 'absolute', right: 14, gap: 12 },
  button: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    elevation: 8,
  },
  pressed: { opacity: 0.8 },
  myLocation: { backgroundColor: colors.surfaceHigh, borderWidth: 1, borderColor: colors.border },
  myLocationIcon: { tintColor: colors.accent },
  icon: { width: 28, height: 28, tintColor: colors.onAccent },
});
