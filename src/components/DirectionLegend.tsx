import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus } from '../feed/parseVehiclePositions';
import { countByDirection, routeName, type Direction } from '../lines/direction';
import { wrappable } from '../lines/lines';
import { colors, directionStyles, PANEL_CARD_HEIGHT } from './theme';

type Props = {
  buses: Bus[];
  /** Main origin and destination of each direction of the line. */
  origins: string[];
  destinations: string[];
  unknownLabel: string;
  busCount: (count: number) => string;
  /** The only direction shown on the map, or null for both. */
  filter: Direction | null;
  onFilter: (direction: Direction | null) => void;
};

/** Colour key of the map. Pressing a direction shows only its buses. */
export function DirectionLegend(props: Props) {
  const { buses, origins, destinations, unknownLabel, busCount, filter, onFilter } = props;
  const counts = countByDirection(buses);
  const directions = ([0, 1] as const).filter((direction) => destinations[direction]);

  return (
    <View style={styles.legend}>
      <View style={styles.rows}>
        {directions.map((direction) => {
          const selected = filter === direction;
          const { color, marker } = directionStyles[direction];
          return (
            <Pressable
              key={direction}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${routeName(origins[direction], destinations[direction])}, ${busCount(counts[direction])}`}
              onPress={() => onFilter(selected ? null : direction)}
              style={({ pressed }) => [
                styles.card,
                selected && { borderColor: color },
                filter !== null && !selected && styles.hidden,
                pressed && styles.pressed,
              ]}
            >
              <Image source={marker} style={styles.marker} />
              <Text style={styles.route} numberOfLines={2}>
                {wrappable(routeName(origins[direction], destinations[direction]))}
              </Text>
              <Text style={[styles.count, { color }]}>{busCount(counts[direction])}</Text>
            </Pressable>
          );
        })}
      </View>
      {counts.unknown > 0 && (
        <Text style={[styles.unknown, filter !== null && styles.hidden]}>
          {unknownLabel}: {busCount(counts.unknown)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { gap: 8 },
  rows: { minHeight: PANEL_CARD_HEIGHT, gap: 6 },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceHigh,
  },
  pressed: { opacity: 0.7 },
  hidden: { opacity: 0.4 },
  marker: { width: 32, height: 38, resizeMode: 'contain' },
  route: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  count: { fontSize: 15, fontWeight: '800' },
  unknown: { fontSize: 13, fontWeight: '600', color: directionStyles.unknown.color },
});
