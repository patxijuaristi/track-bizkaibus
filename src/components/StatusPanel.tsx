import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bus, VehiclePositions } from '../feed/parseVehiclePositions';
import type { LoadError } from '../feed/usePositions';
import { formatTime, messages, type Language } from '../i18n/messages';
import type { Direction } from '../lines/direction';
import { BusCard } from './BusCard';
import { DirectionLegend } from './DirectionLegend';
import { PulsingDot } from './PulsingDot';
import { colors, gradients } from './theme';

/** Positions are normally 1 to 3 minutes old. */
const OLD_AFTER_MINUTES = 5;

const PRIVACY_URL = 'https://juaristech.com/politica-de-privacidad';

type Props = {
  language: Language;
  line: string | null;
  /** Buses of the chosen line. */
  buses: Bus[];
  origins: string[];
  destinations: string[];
  selectedBus: Bus | null;
  positions: VehiclePositions | null;
  error: LoadError | null;
  now: Date;
  filter: Direction | null;
  onFilter: (direction: Direction | null) => void;
  onCloseBus: () => void;
  onRetry: () => void;
};

export function StatusPanel(props: Props) {
  const { language, line, buses, origins, destinations, selectedBus, positions, error, now } = props;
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
    <LinearGradient colors={gradients.card} style={styles.panel}>
      {main && (
        <View style={styles.row}>
          {!positions && <ActivityIndicator color={colors.accent} />}
          <Text style={styles.main}>{main}</Text>
        </View>
      )}
      {selectedBus ? (
        <BusCard language={language} bus={selectedBus} onClose={props.onCloseBus} />
      ) : (
        buses.length > 0 && (
          <DirectionLegend
            buses={buses}
            origins={origins}
            destinations={destinations}
            unknownLabel={text.unknownDirection}
            busCount={text.busCount}
            filter={props.filter}
            onFilter={props.onFilter}
          />
        )
      )}
      {latest && (
        <View style={styles.row}>
          <PulsingDot color={old ? colors.warning : colors.accent} active={!old && !error} />
          <Text style={old ? styles.warning : styles.detail}>
            {(old ? text.oldPositions : text.positions)(formatTime(latest), minutes)}
          </Text>
        </View>
      )}
      {error && (
        <View style={styles.row}>
          <Text style={[styles.warning, styles.errorText]} accessibilityLiveRegion="polite">
            {error === 'format' ? text.formatError : text.connectionError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={props.onRetry}
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>{text.retry}</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.footer}>
        <Text style={styles.source}>{text.source}</Text>
        <Text
          accessibilityRole="link"
          onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})}
          style={styles.privacy}
        >
          {text.privacy}
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: 14,
    gap: 10,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  main: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  detail: { flexShrink: 1, fontSize: 14, color: colors.textMuted },
  warning: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: colors.warning },
  errorText: { flex: 1 },
  retry: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.accent,
  },
  pressed: { opacity: 0.8 },
  retryText: { fontSize: 15, fontWeight: '800', color: colors.onAccent },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  source: { flex: 1, fontSize: 11, color: colors.textMuted },
  privacy: {
    paddingVertical: 10,
    fontSize: 11,
    color: colors.text,
    textDecorationLine: 'underline',
  },
});
