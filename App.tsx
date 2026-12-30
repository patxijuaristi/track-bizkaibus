import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusMap } from './src/components/BusMap';
import { Header } from './src/components/Header';
import { LineSheet } from './src/components/LineSheet';
import { LoadingScreen } from './src/components/LoadingScreen';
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
  saveFavoriteLines,
  saveLanguage,
  saveRecentLines,
  toggleFavorite,
} from './src/preferences/preferences';

const loadPositions = createFeedClient();

const phoneLanguage = () => pickLanguage(getLocales().map((locale) => locale.languageCode));

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recentLines, setRecentLines] = useState<string[]>([]);
  const [favoriteLines, setFavoriteLines] = useState<string[]>([]);
  const [language, setLanguage] = useState<Language>(phoneLanguage);
  const [choosingLine, setChoosingLine] = useState(false);
  const [filter, setFilter] = useState<Direction | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [topHeight, setTopHeight] = useState(0);
  const [bottomHeight, setBottomHeight] = useState(0);
  const { positions, error, checkedAt, refresh } = usePositions(loadPositions);
  const line = recentLines[0] ?? null;

  useEffect(() => {
    loadPreferences().then((saved) => {
      setRecentLines(saved.recentLines);
      setFavoriteLines(saved.favoriteLines);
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
  const selectedBus = shownBuses.find(({ id }) => id === selectedId) ?? null;
  const text = messages[language];
  const finishLoading = useCallback(() => setLoading(false), []);

  const selectLine = (code: string) => {
    const updated = addRecentLine(recentLines, code);
    setRecentLines(updated);
    saveRecentLines(updated);
    if (code !== line) {
      setFilter(null);
      setSelectedId(null);
    }
    setChoosingLine(false);
  };

  const changeFavorite = (code: string) => {
    const updated = toggleFavorite(favoriteLines, code);
    setFavoriteLines(updated);
    saveFavoriteLines(updated);
  };

  return (
    <View style={styles.screen}>
      {ready && (
        <>
          {/* The cards lie over the map: resizing the map can turn it black. */}
          <BusMap
            line={line}
            buses={shownBuses}
            selectedId={selectedId}
            onSelectBus={setSelectedId}
            busTitle={text.bus}
            showAllLabel={text.showAllBuses}
            topInset={topHeight}
            bottomInset={bottomHeight}
          />
          <View
            style={[styles.top, { paddingTop: insets.top + 8 }]}
            onLayout={(event) => setTopHeight(event.nativeEvent.layout.height)}
          >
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
          </View>
          <View
            style={[styles.bottom, { paddingBottom: insets.bottom + 8 }]}
            onLayout={(event) => setBottomHeight(event.nativeEvent.layout.height)}
          >
            <StatusPanel
              language={language}
              line={line}
              buses={buses}
              origins={lineInfo?.origins ?? []}
              destinations={lineInfo?.destinations ?? []}
              selectedBus={selectedBus}
              positions={positions}
              error={error}
              now={checkedAt}
              filter={filter}
              onFilter={setFilter}
              onCloseBus={() => setSelectedId(null)}
              onRetry={refresh}
            />
          </View>
        </>
      )}
      {loading ? (
        <LoadingScreen
          message={text.loading}
          done={ready && (positions !== null || error !== null)}
          onFinished={finishLoading}
        />
      ) : (
        choosingLine && (
          <LineSheet
            language={language}
            lines={lines}
            loaded={positions !== null}
            selected={line}
            favorites={favoriteLines}
            recent={recentLines}
            onToggleFavorite={changeFavorite}
            onSelect={selectLine}
            onClose={() => setChoosingLine(false)}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12 },
});
