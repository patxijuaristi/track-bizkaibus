import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { BusMap } from './src/components/BusMap';
import { Header } from './src/components/Header';
import { LineSheet } from './src/components/LineSheet';
import { StatusPanel } from './src/components/StatusPanel';
import { colors } from './src/components/theme';
import { createFeedClient } from './src/feed/feedClient';
import { usePositions } from './src/feed/usePositions';
import { messages, pickLanguage, type Language } from './src/i18n/messages';
import { tripInfo, type Direction } from './src/lines/direction';
import { linesWithBusCount } from './src/lines/lines';
import {
  addRecentLine,
  loadPreferences,
  saveLanguage,
  saveRecentLines,
} from './src/preferences/preferences';

const loadPositions = createFeedClient();

const phoneLanguage = () => pickLanguage(getLocales().map((locale) => locale.languageCode));

export default function App() {
  const [ready, setReady] = useState(false);
  const [recentLines, setRecentLines] = useState<string[]>([]);
  const [language, setLanguage] = useState<Language>(phoneLanguage);
  const [choosingLine, setChoosingLine] = useState(false);
  const [filter, setFilter] = useState<Direction | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const { positions, error, checkedAt, refresh } = usePositions(loadPositions);
  const line = recentLines[0] ?? null;

  useEffect(() => {
    loadPreferences().then((saved) => {
      setRecentLines(saved.recentLines);
      if (saved.language) setLanguage(saved.language);
      // The first time there is nothing to show until a line is chosen.
      setChoosingLine(saved.recentLines.length === 0);
      setReady(true);
    });
  }, []);

  const lines = useMemo(() => linesWithBusCount(positions?.buses ?? []), [positions]);
  const buses = useMemo(
    () => (positions?.buses ?? []).filter((bus) => bus.line === line),
    [positions, line],
  );
  const shownBuses = useMemo(
    () =>
      filter === null
        ? buses
        : buses.filter((bus) => tripInfo(bus.tripId)?.direction === filter),
    [buses, filter],
  );

  const lineInfo = lines.find(({ code }) => code === line);
  const text = messages[language];

  const selectLine = (code: string) => {
    const updated = addRecentLine(recentLines, code);
    setRecentLines(updated);
    saveRecentLines(updated);
    if (code !== line) setFilter(null);
    setChoosingLine(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        {ready && (
          <>
            <Header
              language={language}
              line={line}
              lineName={lineInfo?.name ?? ''}
              onOpenLines={() => setChoosingLine(true)}
              onChangeLanguage={(value) => {
                setLanguage(value);
                saveLanguage(value);
              }}
            />
            {/* The panel lies over the map: resizing the map can turn it black. */}
            <View style={styles.content}>
              <BusMap
                line={line}
                buses={shownBuses}
                busTitle={text.bus}
                showAllLabel={text.showAllBuses}
                bottomInset={panelHeight}
              />
              <SafeAreaView
                edges={['bottom']}
                style={styles.panel}
                onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
              >
                <StatusPanel
                  language={language}
                  line={line}
                  buses={buses}
                  destinations={lineInfo?.destinations ?? []}
                  positions={positions}
                  error={error}
                  now={checkedAt}
                  filter={filter}
                  onFilter={setFilter}
                  onRetry={refresh}
                />
              </SafeAreaView>
            </View>
            {choosingLine && (
              <LineSheet
                language={language}
                lines={lines}
                loaded={positions !== null}
                selected={line}
                recent={recentLines}
                onSelect={selectLine}
                onClose={() => setChoosingLine(false)}
              />
            )}
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand },
  content: { flex: 1, backgroundColor: colors.surface },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: colors.surface,
    elevation: 8,
  },
});
