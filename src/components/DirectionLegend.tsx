import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus } from '../feed/parseVehiclePositions';
import { countByDirection, type Direction } from '../lines/direction';
import { colors, directionColors } from './theme';

type Props = {
  buses: Bus[];
  /** Main destination of each direction of the line. */
  destinations: string[];
  unknownLabel: string;
  /** The only direction shown on the map, or null for both. */
  filter: Direction | null;
  onFilter: (direction: Direction | null) => void;
};

/** Colour key of the map. Pressing a direction shows only its buses. */
export function DirectionLegend({ buses, destinations, unknownLabel, filter, onFilter }: Props) {
  const counts = countByDirection(buses);
  const directions = ([0, 1] as const).filter((direction) => destinations[direction]);

  return (
    <View style={styles.legend}>
      {directions.map((direction) => {
        const selected = filter === direction;
        const hidden = filter !== null && !selected;
        return (
          <Pressable
            key={direction}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onFilter(selected ? null : direction)}
            style={[
              styles.chip,
              selected && { borderColor: directionColors[direction], borderWidth: 2 },
              hidden && styles.hidden,
            ]}
          >
            <View style={[styles.dot, { backgroundColor: directionColors[direction] }]} />
            <Text style={styles.label}>
              → {destinations[direction]} ({counts[direction]})
            </Text>
          </Pressable>
        );
      })}
      {counts.unknown > 0 && (
        <View style={[styles.unknown, filter !== null && styles.hidden]}>
          <View style={[styles.dot, { backgroundColor: directionColors.unknown }]} />
          <Text style={styles.label}>
            {unknownLabel} ({counts.unknown})
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  unknown: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  hidden: { opacity: 0.45 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  label: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: colors.text },
});
