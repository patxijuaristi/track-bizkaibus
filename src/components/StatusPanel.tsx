import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus, VehiclePositions } from '../feed/parseVehiclePositions';
import type { LoadError } from '../feed/usePositions';
import { formatTime, messages, type Language } from '../i18n/messages';
import { DirectionLegend } from './DirectionLegend';

/** Positions are normally 1 to 3 minutes old. */
const OLD_AFTER_MINUTES = 5;

type Props = {
  language: Language;
  line: string | null;
  /** Buses of the chosen line. */
  buses: Bus[];
  destinations: string[];
  positions: VehiclePositions | null;
  error: LoadError | null;
  now: Date;
  onRetry: () => void;
};

export function StatusPanel({
  language,
  line,
  buses,
  destinations,
  positions,
  error,
  now,
  onRetry,
}: Props) {
  const text = messages[language];

  let main: string | null = null;
  if (positions) {
    if (!line) main = text.chooseLine;
    else if (buses.length === 0) main = text.noBuses(line);
  } else if (!error) {
    main = text.loading;
  }

  const latest = positions?.buses.reduce<Date | null>(
    (newest, bus) => (newest && newest >= bus.recordedAt ? newest : bus.recordedAt),
    null,
  );
  const minutes = latest
    ? Math.max(0, Math.floor((now.getTime() - latest.getTime()) / 60_000))
    : 0;
  const old = minutes >= OLD_AFTER_MINUTES;

  return (
    <View style={styles.panel}>
      {main && <Text style={styles.main}>{main}</Text>}
      {buses.length > 0 && (
        <DirectionLegend
          buses={buses}
          destinations={destinations}
          unknownLabel={text.unknownDirection}
        />
      )}
      {latest && (
        <Text style={old ? styles.warning : styles.detail}>
          {(old ? text.oldPositions : text.positions)(formatTime(latest), minutes)}
        </Text>
      )}
      {error && (
        <View style={styles.errorRow}>
          <Text style={[styles.warning, styles.errorText]} accessibilityLiveRegion="polite">
            {error === 'format' ? text.formatError : text.connectionError}
          </Text>
          <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
            <Text style={styles.retryText}>{text.retry}</Text>
          </Pressable>
        </View>
      )}
      <Text style={styles.source}>{text.source}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  main: { fontSize: 16, fontWeight: '600', color: '#222' },
  detail: { fontSize: 14, color: '#444' },
  warning: { fontSize: 14, fontWeight: '600', color: '#a12a00' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  errorText: { flex: 1 },
  retry: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { fontSize: 15, fontWeight: '700', color: '#01573c' },
  source: { fontSize: 11, color: '#555' },
});
