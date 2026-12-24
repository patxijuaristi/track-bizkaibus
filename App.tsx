import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { createFeedClient } from './src/feed/feedClient';
import type { VehiclePositions } from './src/feed/parseVehiclePositions';
import { linesWithBusCount } from './src/lines/lines';

const loadPositions = createFeedClient();

// Temporary screen to check the data on a phone. Phase 2 replaces it with the map.
export default function App() {
  const [positions, setPositions] = useState<VehiclePositions | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPositions().then(setPositions, (reason) => setError(String(reason)));
  }, []);

  const status =
    error ??
    (positions
      ? `${positions.buses.length} autobuses · ${positions.buses[0]?.recordedAt.toLocaleTimeString() ?? '-'}`
      : 'Cargando…');

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <Text style={styles.status}>{status}</Text>
      <FlatList
        data={positions ? linesWithBusCount(positions.buses) : []}
        keyExtractor={(line) => line.code}
        renderItem={({ item }) => (
          <Text style={styles.line}>
            {item.code} {item.name} ({item.busCount})
          </Text>
        )}
      />
      <Text style={styles.source}>
        Datos: Consorcio de Transportes de Bizkaia (CC BY 4.0), modificados
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 56, paddingBottom: 48, paddingHorizontal: 16 },
  status: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  line: { fontSize: 15, paddingVertical: 6 },
  source: { fontSize: 12, color: '#555', marginTop: 8 },
});
