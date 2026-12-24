import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus } from '../feed/parseVehiclePositions';
import { countByDirection, type Direction } from '../lines/direction';
import { colors, directionStyles } from './theme';

type Props = {
  buses: Bus[];
  /** Main destination of each direction of the line. */
  destinations: string[];
  unknownLabel: string;
  busCount: (count: number) => string;
  /** The only direction shown on the map, or null for both. */
  filter: Direction | null;
  onFilter: (direction: Direction | null) => void;
};

/** Colour key of the map. Pressing a direction shows only its buses. */
export function DirectionLegend(props: Props) {
  const { buses, destinations, unknownLabel, busCount, filter, onFilter } = props;
  const counts = countByDirection(buses);
  const directions = ([0, 1] as const).filter((direction) => destinations[direction]);

  return (
    <View style={styles.legend}>
      <View style={styles.row}>
        {directions.map((direction) => {
          const selected = filter === direction;
          const { color, marker } = directionStyles[direction];
          return (
            <Pressable
              key={direction}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`→ ${destinations[direction]}, ${busCount(counts[direction])}`}
              onPress={() => onFilter(selected ? null : direction)}
              style={({ pressed }) => [
                styles.card,
                selected && { borderColor: color },
                filter !== null && !selected && styles.hidden,
                pressed && styles.pressed,
              ]}
            >
              <Image source={marker} style={styles.marker} />
              <View style={styles.texts}>
                <Text style={styles.destination} numberOfLines={2}>
                  → {destinations[direction]}
                </Text>
                <Text style={[styles.count, { color }]}>{busCount(counts[direction])}</Text>
              </View>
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
  row: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 72,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceHigh,
  },
  pressed: { opacity: 0.7 },
  hidden: { opacity: 0.4 },
  marker: { width: 42, height: 50, resizeMode: 'contain' },
  texts: { flex: 1, gap: 2 },
  destination: { fontSize: 13, fontWeight: '700', color: colors.text },
  count: { fontSize: 15, fontWeight: '800' },
  unknown: { fontSize: 13, fontWeight: '600', color: directionStyles.unknown.color },
});
