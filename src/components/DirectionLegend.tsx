import { StyleSheet, Text, View } from 'react-native';

import type { Bus } from '../feed/parseVehiclePositions';
import { countByDirection } from '../lines/direction';
import { directionColors } from './directionColors';

type Props = {
  buses: Bus[];
  /** Main destination of each direction of the line. */
  destinations: string[];
  unknownLabel: string;
};

export function DirectionLegend({ buses, destinations, unknownLabel }: Props) {
  const counts = countByDirection(buses);
  const rows = [
    { key: 0, label: `→ ${destinations[0]}`, show: !!destinations[0] },
    { key: 1, label: `→ ${destinations[1]}`, show: !!destinations[1] },
    { key: 'unknown', label: unknownLabel, show: counts.unknown > 0 },
  ] as const;

  return (
    <View style={styles.legend}>
      {rows
        .filter((row) => row.show)
        .map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: directionColors[row.key] }]} />
            <Text style={styles.label}>
              {row.label} ({counts[row.key]})
            </Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  label: { fontSize: 15, fontWeight: '600', color: '#222' },
});
