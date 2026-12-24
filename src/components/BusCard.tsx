import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus } from '../feed/parseVehiclePositions';
import { formatTime, messages, type Language } from '../i18n/messages';
import { tripInfo } from '../lines/direction';
import { colors, directionStyles } from './theme';

type Props = { language: Language; bus: Bus; onClose: () => void };

/** Details of the bus pressed on the map. */
export function BusCard({ language, bus, onClose }: Props) {
  const text = messages[language];
  const trip = tripInfo(bus.tripId);
  const { color } = directionStyles[trip?.direction ?? 'unknown'];

  return (
    <View style={[styles.card, { borderColor: color }]}>
      <Image source={require('../../assets/bus/three-quarter.png')} style={styles.image} />
      <View style={styles.details}>
        <Text style={[styles.destination, { color }]}>
          {trip ? `→ ${trip.destination}` : text.unknownDirection}
        </Text>
        <Text style={styles.detail}>{text.bus(bus.id)}</Text>
        <Text style={styles.detail}>{text.positionTime(formatTime(bus.recordedAt))}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text.close}
        onPress={onClose}
        style={styles.close}
      >
        <Image source={require('../../assets/ui/close.png')} style={styles.closeIcon} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceHigh,
  },
  image: { width: 112, height: 66, resizeMode: 'contain' },
  details: { flex: 1, gap: 2 },
  destination: { fontSize: 17, fontWeight: '800' },
  detail: { fontSize: 13, color: colors.textMuted },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 20, height: 20, tintColor: colors.textMuted },
});
